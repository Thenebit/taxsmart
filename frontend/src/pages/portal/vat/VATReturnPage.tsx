import React, { useState, useEffect } from 'react'
import { Steps, Alert, Icon, Modal } from '../../../components/ui'
import { formatCurrency, calcVAT } from '../../../utils/helpers'
import { taxApi, businessApi } from '../../../services/api'
import { useTaxRates } from '../../../hooks/useTaxRates'
import toast from 'react-hot-toast'

const steps = ['Business Info', 'Output VAT', 'Input VAT', 'Review & Submit']
const statusColor = (s: string) => ({ draft: 'badge-neutral', submitted: 'badge-info', accepted: 'badge-success', rejected: 'badge-danger', pending: 'badge-warning', DRAFT: 'badge-neutral', FILED: 'badge-success' }[s] || 'badge-neutral')

const VATReturnPage: React.FC = () => {
  const [view, setView] = useState<'list' | 'wizard'>('list')
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [filings, setFilings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [business, setBusiness] = useState<any>(null)
  const { rates } = useTaxRates()
  const vatRate = rates.find(r => r.key === 'vat_standard')?.rate || 15

  const [vatData, setVatData] = useState({ period: 'Q1 2026', totalSales: '', outputVAT: '', totalPurchases: '', inputVAT: '' })

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [f, b] = await Promise.allSettled([taxApi.list() as Promise<any[]>, businessApi.get()])
        if (f.status === 'fulfilled') setFilings(Array.isArray(f.value) ? f.value.filter((x: any) => x.tax_type === 'VAT' || x.tax_type === 'vat') : [])
        if (b.status === 'fulfilled') setBusiness(b.value)
      } catch { /* ignore */ }
      setLoading(false)
    }
    load()
  }, [])

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const due = new Date()
      due.setMonth(due.getMonth() + 1, 30)
      await taxApi.create({
        tax_type: 'VAT', period: vatData.period,
        due_date: due.toISOString().slice(0, 10),
        calculated_data: { total_sales: vatData.totalSales, output_vat: vatData.outputVAT, total_purchases: vatData.totalPurchases, input_vat: vatData.inputVAT }
      })
      toast.success(`VAT Return for ${vatData.period} submitted successfully!`)
      setView('list'); setStep(0)
      const data = await taxApi.list() as any[]
      setFilings(data.filter((x: any) => x.tax_type === 'VAT' || x.tax_type === 'vat'))
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Submission failed') }
    finally { setSubmitting(false) }
  }

  if (view === 'list') return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div><h1 className="page-title">VAT Returns</h1><p className="page-subtitle">VAT Standard Rate: {vatRate}% + NHIL 2.5% + GETFund 2.5% (2026 GRA)</p></div>
        <button className="btn-primary" onClick={() => setView('wizard')}><Icon name="add" size="sm" />New VAT Return</button>
      </div>
      <Alert type="info" title="2026 Update">COVID-19 levy has been removed. Current composite rate: VAT {vatRate}% + NHIL 2.5% + GETFund 2.5% = {vatRate + 5}% on standard-rated supplies.</Alert>
      {loading ? (
        <div className="space-y-3">{[1,2].map(i=><div key={i} className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"/>)}</div>
      ) : filings.length === 0 ? (
        <div className="card p-16 text-center text-slate-400">
          <Icon name="receipt_long" size="xl" className="block mx-auto mb-3 opacity-40"/>
          <p className="font-semibold text-lg mb-1">No VAT returns yet</p>
          <p className="text-sm mb-4">File your first VAT return to get started</p>
          <button className="btn-primary mx-auto" onClick={() => setView('wizard')}><Icon name="add" size="sm"/>New VAT Return</button>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {filings.map((f: any) => (
            <div key={f.id} className="p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{f.period}</p>
                <p className="text-sm text-slate-500">Due: {f.due_date?.slice(0,10)} {f.gra_reference && `• Ref: ${f.gra_reference}`}</p>
              </div>
              <div className="flex items-center gap-4">
                {f.total_payable && <p className="font-extrabold text-primary">{formatCurrency(f.total_payable)}</p>}
                <span className={statusColor(f.status)}>{f.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <button className="btn-ghost" onClick={()=>{setView('list');setStep(0)}}><Icon name="arrow_back" size="sm"/>Back</button>
        <div><h1 className="page-title">New VAT Return</h1><p className="page-subtitle">Step {step+1} of {steps.length}</p></div>
      </div>
      <Steps steps={steps} current={step}/>
      <div className="card p-6 space-y-4">
        {step === 0 && (<>
          <h3 className="font-bold">Business & Period</h3>
          {business && <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4"><p className="font-bold">{business.name}</p><p className="text-sm text-slate-500">TIN: {business.tin || 'Not set'} · VAT No: {business.vat_number || 'Not set'}</p></div>}
          <div><label className="label">Tax Period *</label><select className="input-field" value={vatData.period} onChange={e=>setVatData(v=>({...v,period:e.target.value}))}>
            {['Q1 2026','Q2 2026','Q3 2026','Q4 2026','January 2026','February 2026','March 2026'].map(p=><option key={p}>{p}</option>)}
          </select></div>
        </>)}
        {step === 1 && (<>
          <h3 className="font-bold">Output VAT (Sales)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Total Standard-Rated Sales (GHS) *</label><input className="input-field" type="number" placeholder="0.00" value={vatData.totalSales} onChange={e=>{const v=parseFloat(e.target.value)||0;setVatData(x=>({...x,totalSales:e.target.value,outputVAT:String(v*vatRate/100)}))}}/></div>
            <div><label className="label">Output VAT ({vatRate}%)</label><input className="input-field bg-slate-50" readOnly value={vatData.outputVAT?formatCurrency(parseFloat(vatData.outputVAT)):'0.00'}/></div>
          </div>
        </>)}
        {step === 2 && (<>
          <h3 className="font-bold">Input VAT (Purchases)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Total Purchases (GHS)</label><input className="input-field" type="number" placeholder="0.00" value={vatData.totalPurchases} onChange={e=>{const v=parseFloat(e.target.value)||0;setVatData(x=>({...x,totalPurchases:e.target.value,inputVAT:String(v*vatRate/100)}))}}/></div>
            <div><label className="label">Input VAT ({vatRate}%)</label><input className="input-field bg-slate-50" readOnly value={vatData.inputVAT?formatCurrency(parseFloat(vatData.inputVAT)):'0.00'}/></div>
          </div>
        </>)}
        {step === 3 && (<>
          <h3 className="font-bold">Review & Submit</h3>
          <div className="space-y-3">
            {[['Period',vatData.period],['Total Sales',formatCurrency(parseFloat(vatData.totalSales)||0)],['Output VAT',formatCurrency(parseFloat(vatData.outputVAT)||0)],['Input VAT Deductible',formatCurrency(parseFloat(vatData.inputVAT)||0)],['Net VAT Payable',formatCurrency((parseFloat(vatData.outputVAT)||0)-(parseFloat(vatData.inputVAT)||0))]].map(([l,v])=>(
              <div key={l} className="flex justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl"><span className="text-sm text-slate-600 dark:text-slate-400">{l}</span><span className="font-bold text-slate-900 dark:text-white">{v}</span></div>
            ))}
          </div>
        </>)}
      </div>
      <div className="flex gap-3">
        {step > 0 && <button className="btn-secondary" onClick={()=>setStep(s=>s-1)}><Icon name="arrow_back" size="sm"/>Back</button>}
        {step < 3 ? (
          <button className="btn-primary ml-auto" onClick={()=>setStep(s=>s+1)}>Continue <Icon name="arrow_forward" size="sm"/></button>
        ) : (
          <button className="btn-primary ml-auto" onClick={handleSubmit} disabled={submitting}>
            {submitting?<><Icon name="autorenew" size="sm" className="animate-spin"/>Submitting...</>:<><Icon name="send" size="sm"/>Submit to GRA</>}
          </button>
        )}
      </div>
    </div>
  )
}
export default VATReturnPage
