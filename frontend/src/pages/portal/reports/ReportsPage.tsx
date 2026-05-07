import React, { useState } from 'react'
import { Icon } from '../../../components/ui'
import { api } from '../../../services/api'
import toast from 'react-hot-toast'

const types = [
  { id: 'vat', icon: 'receipt_long', title: 'VAT Liability Report', desc: 'Output VAT, input VAT and net VAT position' },
  { id: 'cit', icon: 'account_balance', title: 'CIT Computation Report', desc: 'Chargeable income, deductions and tax liability' },
  { id: 'paye', icon: 'people', title: 'PAYE Summary', desc: 'Monthly payroll tax deductions and SSNIT' },
  { id: 'income', icon: 'trending_up', title: 'Income Statement', desc: 'Revenue and expenses for the period' },
  { id: 'balance', icon: 'balance', title: 'Balance Sheet', desc: 'Assets, liabilities and equity position' },
  { id: 'cashflow', icon: 'waterfall_chart', title: 'Cash Flow Statement', desc: 'Operating, investing and financing activities' },
  { id: 'tax_position', icon: 'analytics', title: 'Tax Position Summary', desc: 'All taxes — liability, filed and outstanding' },
  { id: 'audit', icon: 'fact_check', title: 'Audit Readiness Report', desc: 'Compliance checklist for GRA audit preparation' },
]

const ReportsPage: React.FC = () => {
  const [generating, setGenerating] = useState<string | null>(null)
  const [periodStart, setPeriodStart] = useState(new Date().getFullYear() + '-01-01')
  const [periodEnd, setPeriodEnd] = useState(new Date().toISOString().slice(0, 10))
  const [format, setFormat] = useState<'json' | 'pdf' | 'excel'>('pdf')

  const generate = async (reportType: string) => {
    setGenerating(reportType)
    try {
      const res = await api.post<{ download_url?: string }>('/reports/generate', { report_type: reportType, period_start: periodStart, period_end: periodEnd, format })
      if (res.download_url) {
        window.open(res.download_url, '_blank')
        toast.success(`${types.find(t=>t.id===reportType)?.title} generated — downloading`)
      } else {
        toast.success('Report generated successfully')
      }
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Could not generate report'
      if (msg.includes('pandas') || msg.includes('reportlab')) toast.error('Report generation requires paid plan — upgrade to access PDF/Excel exports')
      else toast.error(msg)
    } finally { setGenerating(null) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Reports</h1><p className="page-subtitle">Generate financial and tax reports directly from your database</p></div>
      <div className="card p-5">
        <h3 className="font-bold text-slate-900 dark:text-white mb-4">Report Parameters</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div><label className="label">Period Start</label><input className="input-field" type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)}/></div>
          <div><label className="label">Period End</label><input className="input-field" type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)}/></div>
          <div><label className="label">Format</label><select className="input-field" value={format} onChange={e => setFormat(e.target.value as 'json' | 'pdf' | 'excel')}>
            <option value="json">Web View (JSON)</option>
            <option value="pdf">PDF Download</option>
            <option value="excel">Excel Download</option>
          </select></div>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {types.map(t => (
          <div key={t.id} className="card p-5 hover:shadow-md transition-all group">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mb-3 group-hover:bg-primary transition-colors"><Icon name={t.icon} size="sm" className="text-primary group-hover:text-white"/></div>
            <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1">{t.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">{t.desc}</p>
            <button className="btn-primary w-full justify-center text-xs" onClick={() => generate(t.id)} disabled={generating === t.id}>
              {generating === t.id ? <><Icon name="autorenew" size="sm" className="animate-spin"/>Generating...</> : <><Icon name={format === 'pdf' ? 'picture_as_pdf' : format === 'excel' ? 'grid_on' : 'open_in_new'} size="sm"/>Generate</>}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
export default ReportsPage
