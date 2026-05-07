"""
Reports endpoint — generates financial and tax reports.
Uses pandas for data aggregation, reportlab for PDF generation.
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone
import io

from app.core.database import get_db
from app.api.v1.deps import get_current_user, get_current_business
from app.models import User, Business, Transaction, TaxFiling

router = APIRouter()


class ReportRequest(BaseModel):
    report_type: str  # income_statement, vat_liability, paye_summary, cit_computation, tax_position
    period_start: Optional[str] = None
    period_end: Optional[str] = None
    format: str = "json"  # json, pdf, excel


@router.get("/")
async def list_available_reports():
    """Return list of available report types."""
    return [
        {"id": "income_statement",  "title": "Income Statement",       "category": "Financial"},
        {"id": "balance_sheet",     "title": "Balance Sheet",           "category": "Financial"},
        {"id": "cash_flow",         "title": "Cash Flow Statement",     "category": "Financial"},
        {"id": "vat_liability",     "title": "VAT Liability Report",    "category": "Tax"},
        {"id": "paye_summary",      "title": "PAYE Summary Report",     "category": "Tax"},
        {"id": "cit_computation",   "title": "CIT Computation Report",  "category": "Tax"},
        {"id": "wht_schedule",      "title": "WHT Certificate Schedule","category": "Tax"},
        {"id": "tax_position",      "title": "Tax Position Summary",    "category": "Tax"},
        {"id": "audit_readiness",   "title": "Audit Readiness Report",  "category": "Compliance"},
    ]


@router.post("/generate")
async def generate_report(
    data: ReportRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """
    Generate a report using pandas for computation.
    Returns JSON data or triggers PDF/Excel download.
    """
    try:
        import pandas as pd
    except ImportError:
        raise HTTPException(500, "pandas not available — required for report generation")

    # Fetch transactions for the period
    query = select(Transaction).where(Transaction.business_id == business.id)
    if data.period_start:
        query = query.where(Transaction.date >= datetime.fromisoformat(data.period_start))
    if data.period_end:
        query = query.where(Transaction.date <= datetime.fromisoformat(data.period_end))

    result = await db.execute(query)
    transactions = result.scalars().all()

    # Convert to pandas DataFrame
    records = [
        {
            "date": t.date,
            "description": t.description,
            "amount": t.amount,
            "type": t.type.value if hasattr(t.type, 'value') else str(t.type),
            "category": t.category or "Uncategorised",
            "vat_amount": t.vat_amount or 0,
            "wht_amount": t.wht_amount or 0,
        }
        for t in transactions
    ]

    df = pd.DataFrame(records) if records else pd.DataFrame(
        columns=["date", "description", "amount", "type", "category", "vat_amount", "wht_amount"]
    )

    if not df.empty:
        income_df = df[df["type"] == "INCOME"]
        expense_df = df[df["type"] == "EXPENSE"]
        total_income = float(income_df["amount"].sum())
        total_expenses = float(expense_df["amount"].sum())
        net_profit = total_income - total_expenses
        total_vat = float(df["vat_amount"].sum())
        total_wht = float(df["wht_amount"].sum())

        income_by_category = income_df.groupby("category")["amount"].sum().to_dict()
        expense_by_category = expense_df.groupby("category")["amount"].sum().to_dict()
    else:
        total_income = total_expenses = net_profit = total_vat = total_wht = 0.0
        income_by_category = expense_by_category = {}

    report_data = {
        "report_type": data.report_type,
        "business_name": business.name,
        "period_start": data.period_start,
        "period_end": data.period_end,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "total_income": total_income,
            "total_expenses": total_expenses,
            "net_profit": net_profit,
            "total_vat_collected": total_vat,
            "total_wht_deducted": total_wht,
        },
        "income_by_category": income_by_category,
        "expense_by_category": expense_by_category,
        "transaction_count": len(records),
    }

    if data.format == "pdf":
        return await _generate_pdf(report_data, business.name)
    elif data.format == "excel":
        return await _generate_excel(df, report_data, business.name)

    return report_data


async def _generate_pdf(report_data: dict, business_name: str):
    """Generate PDF report using reportlab."""
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, Spacer
        from reportlab.lib.enums import TA_CENTER, TA_RIGHT
    except ImportError:
        raise HTTPException(500, "reportlab not available — required for PDF generation")

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    # Header
    title_style = ParagraphStyle('Title', parent=styles['Title'], fontSize=18, textColor=colors.HexColor('#135bec'), spaceAfter=6)
    story.append(Paragraph(f"TaxSmart GH — {report_data['report_type'].replace('_', ' ').title()}", title_style))
    story.append(Paragraph(f"<b>Business:</b> {business_name}", styles['Normal']))
    story.append(Paragraph(f"<b>Generated:</b> {report_data['generated_at'][:10]}", styles['Normal']))
    story.append(Spacer(1, 0.5*cm))

    # Summary table
    s = report_data['summary']
    table_data = [
        ['Metric', 'Amount (GHS)'],
        ['Total Income', f"{s['total_income']:,.2f}"],
        ['Total Expenses', f"{s['total_expenses']:,.2f}"],
        ['Net Profit / (Loss)', f"{s['net_profit']:,.2f}"],
        ['Total VAT Collected', f"{s['total_vat_collected']:,.2f}"],
        ['Total WHT Deducted', f"{s['total_wht_deducted']:,.2f}"],
    ]
    tbl = Table(table_data, colWidths=[12*cm, 5*cm])
    tbl.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#135bec')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('FONTSIZE', (0,0), (-1,-1), 10),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.HexColor('#f8fafc'), colors.white]),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ('ALIGN', (1,0), (1,-1), 'RIGHT'),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(tbl)

    doc.build(story)
    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="report_{report_data["report_type"]}.pdf"'}
    )


async def _generate_excel(df, report_data: dict, business_name: str):
    """Generate Excel report using openpyxl via pandas."""
    try:
        import pandas as pd
        import openpyxl
    except ImportError:
        raise HTTPException(500, "openpyxl not available — required for Excel export")

    buffer = io.BytesIO()
    with pd.ExcelWriter(buffer, engine='openpyxl') as writer:
        # Summary sheet
        summary = report_data['summary']
        summary_df = pd.DataFrame([
            {"Metric": k.replace('_', ' ').title(), "Amount (GHS)": v}
            for k, v in summary.items()
        ])
        summary_df.to_excel(writer, sheet_name='Summary', index=False)

        # Transactions sheet
        if not df.empty:
            df.to_excel(writer, sheet_name='Transactions', index=False)

        # Income by category
        if report_data.get('income_by_category'):
            pd.DataFrame(
                report_data['income_by_category'].items(),
                columns=['Category', 'Amount']
            ).to_excel(writer, sheet_name='Income by Category', index=False)

    buffer.seek(0)
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="report_{report_data["report_type"]}.xlsx"'}
    )
