"""
Documents endpoint — secure upload, storage, pdfplumber extraction, OCR-ready.
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
import os
import io

from app.core.database import get_db
from app.api.v1.deps import get_current_user, get_current_business
from app.models import User, Business, Document
from app.services.file_service import save_upload, delete_upload
from app.core.config import settings

router = APIRouter()


@router.get("/")
async def list_documents(
    document_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """List all documents for the business."""
    query = select(Document).where(Document.business_id == business.id)
    if document_type:
        query = query.where(Document.document_type == document_type)
    result = await db.execute(query)
    docs = result.scalars().all()
    return [
        {
            "id": str(d.id),
            "file_name": d.file_name,
            "document_type": d.document_type,
            "file_type": d.file_type,
            "file_size": d.file_size,
            "description": d.description,
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "url": f"/uploads/{d.file_path}" if d.file_path else None,
        }
        for d in docs
    ]


@router.post("/", status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    document_type: str = "general",
    description: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """
    Upload a document. Supports PDF, Excel, Word, images.
    Automatically extracts text content from PDFs using pdfplumber.
    """
    file_path = await save_upload(file, subfolder="documents")

    # Extract text from PDF using pdfplumber
    extracted_text = None
    if file.content_type == "application/pdf" or (file.filename or "").endswith(".pdf"):
        extracted_text = await _extract_pdf_text(file_path)

    doc = Document(
        business_id=business.id,
        uploaded_by=current_user.id,
        file_name=file.filename or "upload",
        file_path=file_path,
        file_type=file.content_type or "application/octet-stream",
        file_size=os.path.getsize(os.path.join(settings.UPLOAD_DIR, file_path)) if os.path.exists(os.path.join(settings.UPLOAD_DIR, file_path)) else 0,
        document_type=document_type,
        description=description,
        ocr_extracted_data={"extracted_text": extracted_text} if extracted_text else None,
    )
    db.add(doc)
    await db.commit()

    return {
        "id": str(doc.id),
        "file_name": doc.file_name,
        "document_type": doc.document_type,
        "url": f"/uploads/{doc.file_path}",
        "extracted_text_length": len(extracted_text) if extracted_text else 0,
        "message": "Document uploaded successfully"
    }


async def _extract_pdf_text(file_path: str) -> Optional[str]:
    """Extract text from PDF using pdfplumber."""
    try:
        import pdfplumber
        full_path = os.path.join(settings.UPLOAD_DIR, file_path)
        if not os.path.exists(full_path):
            return None
        text_parts = []
        with pdfplumber.open(full_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(page_text)
        return "\n\n".join(text_parts) if text_parts else None
    except ImportError:
        return None  # pdfplumber not available - skip extraction
    except Exception:
        return None  # PDF unreadable - still save the file


@router.delete("/{doc_id}")
async def delete_document(
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """Delete a document."""
    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.business_id == business.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Document not found")

    await delete_upload(doc.file_path)
    await db.delete(doc)
    await db.commit()
    return {"message": "Document deleted"}


@router.get("/{doc_id}/download")
async def download_document(
    doc_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    business: Business = Depends(get_current_business),
):
    """Download a document."""
    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.business_id == business.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(404, "Document not found")

    full_path = os.path.join(settings.UPLOAD_DIR, doc.file_path)
    if not os.path.exists(full_path):
        raise HTTPException(404, "File not found on disk")

    def iter_file():
        with open(full_path, "rb") as f:
            yield from f

    return StreamingResponse(
        iter_file(),
        media_type=doc.file_type or "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{doc.file_name}"'}
    )
