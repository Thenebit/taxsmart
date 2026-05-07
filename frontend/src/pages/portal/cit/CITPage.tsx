import React, { useState, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { formatCurrency } from '../../../utils/helpers'
import { taxApi } from '../../../services/api'
import { useTaxRates } from '../../../hooks/useTaxRates'
import toast from 'react-hot-toast'

const CITPage: React.FC = () => {
  const [filings, setFilings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [computing, setComputing] = useState(false)
  const { rates } = useTaxRates()
  const citRate = rates.find(r => r.key === 'cit_standard')?.rate || 25
  const [income, setIncome] = useState('')
  const [deductions, setDeductions] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try { const d = await taxApi.list() as any[]; setFilings(Array.isArray(d) ? d.filter((x: any) => x.tax_type === 'CIT' || x.tax_type === 'cit') : []) }
      catch { } finally { setLoading(false) }
    }
    load()
  }, [])

  const chargeableIncome = Math.max(0, (parseFloat(income) || 0) - (parseFloat(deductions) || 0))
  const taxLiability = chargeableIncome * citRate / 100
  const quarterlyInstallment = taxLiability / 4

  const handleSubmit = async () => {
    if (!income) { toast.error('Total income is required'); return }
    setComputing(true)
    try {
      const due = new Date(new Date().getFullYear(), 3, 30) // April 30
      await taxApi.create({ tax_type: 'CIT', period: `FY ${new Date().getFullYear()}`, due_date: due.toISOString().slice(0, 10), calculated_data: { total_income: income, allowable_deductions: deductions, chargeable_income: chargeableIncome, cit_rate: citRate, tax_liability: taxLiability, quarterly_installment: quarterlyInstallment } })
      toast.success('CIT computation saved')
      const d = await taxApi.list() as any[]
      setFilings(d.filter((x: any) => x.tax_type === 'CIT' || x.tax_type === 'cit'))
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Could not save') }
    finally { setComputing(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Corporate Income Tax</h1><p className="page-subtitle">CIT Rate: {citRate}% (2026) — rates loaded live from database</p></div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="font-bold text-slate-900 dark:text-white">Compute CIT</h3>
          <div><label className="label">Total Gross Income (GHS)</label><input className="input-field" type="number" placeholder="500000" value={income} onChange={e=>setIncome(e.target.value)}/></div>
          <div><label className="label">Allowable Deductions (GHS)</label><input className="input-field" type="number" placeholder="50000" value={deductions} onChange={e=>setDeductions(e.target.value)}/><p className="text-xs text-slate-400 mt-1">Capital allowances, R&D, bad debts, training expenses per ITA 2015</p></div>
          {income && (
            <div className="bg-primary/5 dark:bg-primary/10 border border-primary/20 rounded-xl p-4 space-y-2">
              {[['Total Income', parseFloat(income)||0], ['Allowable Deductions', parseFloat(deductions)||0], ['Chargeable Income', chargeableIncome], ['CIT ({citRate}%)', taxLiability], ['Quarterly Installment', quarterlyInstallment]].map(([l, v]) => (
                <div key={String(l)} className="flex justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">{String(l).replace('{citRate}', String(citRate))}</span>
                  <span className={String(l).includes('CIT') || String(l).includes('Quarterly') ? 'font-extrabold text-primary' : 'font-semibold text-slate-900 dark:text-white'}>{formatCurrency(Number(v))}</span>
                </div>
              ))}
            </div>
          )}
          <button className="btn-primary w-full justify-center" onClick={handleSubmit} disabled={!income || computing}>
            {computing ? <><Icon name="autorenew" size="sm" className="animate-spin"/>Saving...</> : <><Icon name="save" size="sm"/>Save Computation</>}
          </button>
        </div>
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-bold text-slate-900 dark:text-white mb-3">Installment Deadlines (2026)</h3>
            <div className="space-y-2">
              {[['Q1 Installment','31 March 2026'],['Q2 Installment','30 June 2026'],['Q3 Installment','30 September 2026'],['Q4 / Final','31 December 2026']].map(([q,d])=>(
                <div key={q} className="flex justify-between text-sm p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{q}</span>
                  <span className="text-slate-500">{d}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-bold text-slate-900 dark:text-white mb-3">CIT History ({loading ? '...' : filings.length} records)</h3>
            {loading ? <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"/>
              : filings.length === 0 ? <p className="text-sm text-slate-400 py-4 text-center">No CIT filings yet. Use the computation tool on the left.</p>
              : filings.map((f: any) => (
              <div key={f.id} className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <div><p className="font-semibold text-sm">{f.period}</p><p className="text-xs text-slate-400">Due: {f.due_date?.slice(0,10)}</p></div>
                <span className={f.status === 'FILED' ? 'badge-success' : 'badge-neutral'}>{f.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
export default CITPage
