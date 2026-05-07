import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useTaxRates } from '../../../hooks/useTaxRates'
import { Icon } from '../../../components/ui'

const mods = [
  { id: 'vat', icon: 'receipt_long', title: 'Value Added Tax (VAT)', sub: 'NHIL 2.5% + GETFund 2.5%', desc: 'File quarterly/monthly VAT returns. Includes NHIL (2.5%) and GETFund (2.5%) computations per GRA guidelines.', badge: 'badge-warning', path: '/vat' },
  { id: 'cit', icon: 'account_balance', title: 'Corporate Income Tax (CIT)', sub: 'DT0103 — Installments', desc: 'Compute chargeable income, manage quarterly installments, claim allowable deductions and file annual CIT returns.', badge: 'badge-success', path: '/cit' },
  { id: 'paye', icon: 'people', title: 'PAYE Processing', sub: '2026 Tax Bands — SSNIT', desc: 'Process monthly payroll, compute Ghana `${YEAR}` tax bands, SSNIT (5.5% employee + 13% employer), generate payslips.', badge: 'badge-warning', path: '/paye' },
  { id: 'wht', icon: 'description', title: 'Withholding Tax (WHT)', sub: 'Certificates — Refund Claims', desc: 'Issue WHT certificates, manage submissions, process refund claims and track all withholding obligations.', badge: 'badge-info', path: '/wht' },
]

const YEAR = new Date().getFullYear()

const TaxEnginePage: React.FC = () => {
  const navigate = useNavigate()
  const { rates, loading } = useTaxRates()

  // Pull live rates from DB
  const vatRate = rates.find(r => r.key === 'vat_standard')?.rate || 15
  const citRate = rates.find(r => r.key === 'cit_standard')?.rate || 25
  const whtServices = rates.find(r => r.key === 'wht_services')?.rate || 5
  const ssnitEmp = rates.find(r => r.key === 'ssnit_employee')?.rate || 5.5
  const ssnitEmpr = rates.find(r => r.key === 'ssnit_employer')?.rate || 13

  const displayRates = [
    { l: 'Standard VAT', v: `${vatRate}%`, s: '+ NHIL 2.5% + GETFund 2.5%' },
    { l: 'Corporate Tax', v: `${citRate}%`, s: 'Chargeable income' },
    { l: 'WHT — Services', v: `${whtServices}%`, s: 'Resident suppliers' },
    { l: 'SSNIT Employee', v: `${ssnitEmp}%`, s: 'Of basic salary' },
    { l: 'SSNIT Employer', v: `${ssnitEmpr}%`, s: 'Of basic salary' },
    { l: 'PAYE Top Band', v: '35%', s: 'Above GHS 19,659/mo' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Tax Engine</h1><p className="page-subtitle">2026 GRA-compliant tax computation modules — rates loaded live from database</p></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {mods.map(m => (
          <div key={m.id} className="card p-6 hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer" onClick={() => navigate(m.path)}>
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-4"><Icon name={m.icon} className="text-primary" /></div>
            <h3 className="font-extrabold text-slate-900 dark:text-white mb-1">{m.title}</h3>
            <p className="text-xs font-semibold text-primary mb-2">{m.sub}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-4">{m.desc}</p>
            <button className="btn-primary w-full justify-center text-xs">Open Module →</button>
          </div>
        ))}
      </div>
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Icon name="percent" size="sm" className="text-primary" />2026 GRA Tax Rates {loading && <span className="text-xs text-slate-400">(loading...)</span>}
          </h3>
          
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {displayRates.map(r => (
            <div key={r.l} className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mb-1">{r.l}</p>
              <p className="text-xl font-black text-primary">{loading ? '...' : r.v}</p>
              <p className="text-xs text-slate-400 mt-0.5">{r.s}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
export default TaxEnginePage
