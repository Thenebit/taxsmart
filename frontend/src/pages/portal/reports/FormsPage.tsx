import React from 'react'
import { Icon } from '../../../components/ui'
import { useTaxRates } from '../../../hooks/useTaxRates'

const YEAR = new Date().getFullYear()
const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

const forms = [
  { name: 'VAT 3 — Standard Rate Return', ref: 'GRA-VAT-003', type: 'VAT', url: 'https://gra.gov.gh/vat/', isInternal: false },
  { name: 'DT0103 — Annual Income Tax Return', ref: 'DT0103', type: 'CIT/PIT', url: 'https://gra.gov.gh/income-tax/', isInternal: false },
  { name: 'WHT Certificate Template', ref: 'GRA-WHT-001', type: 'WHT', url: 'https://gra.gov.gh/withholding-tax/', isInternal: false },
  { name: 'Monthly PAYE Return', ref: 'GRA-PAYE-001', type: 'PAYE', url: 'https://gra.gov.gh/personal-income-tax/', isInternal: false },
  { name: 'SSNIT Monthly Contribution F2', ref: 'SSNIT-F2', type: 'SSNIT', url: 'https://ssnit.org.gh', isInternal: false },
  { name: 'Transaction Import Template (CSV)', ref: 'TXGH-CSV-001', type: 'Import', url: `${API_BASE}/transactions/template/csv`, isInternal: true },
]

// GRA notices link to the main notices page — no deep links that 404
const notices = [
  { title: `GRA ${YEAR} Tax Rates Gazette`, type: 'Rate Update', urgent: true, url: 'https://gra.gov.gh' },
  { title: `New PAYE Bands Effective January ${YEAR}`, type: 'Tax Update', urgent: false, url: 'https://gra.gov.gh' },
  { title: 'VAT on Digital Services', type: 'Regulation', urgent: true, url: 'https://gra.gov.gh' },
  { title: 'GRA Taxpayer Portal — File Online', type: 'Filing', urgent: false, url: 'https://taxpayerportal.gra.gov.gh' },
]

const FormsPage: React.FC = () => {
  const { rates, loading } = useTaxRates()

  // Build quick reference from live DB rates
  const rateRows = rates.length > 0
    ? rates.slice(0, 12).map(r => [r.name, `${r.rate}%`, r.description || r.category])
    : [
        ['VAT Standard','15%','+ NHIL 2.5% + GETFund 2.5% = 20% composite'],
        ['Corporate Tax (CIT)','25%','Chargeable income (35% for mining/petroleum)'],
        ['WHT — Services','5%','Payments to resident service providers'],
        ['WHT — Goods','3%','Payments for goods from residents'],
        ['WHT — Dividends','8%','Distributions to resident shareholders'],
        ['PAYE Top Band','35%','Monthly income above GHS 19,659'],
        ['SSNIT Employer','13%','Of basic salary paid monthly'],
        ['SSNIT Employee','5.5%','Deducted from employee basic salary'],
      ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">GRA Forms & Templates</h1><p className="page-subtitle">Official GRA forms and downloadable templates — updated for {YEAR}</p></div>

      {/* Forms list */}
      <div className="card divide-y divide-slate-100 dark:divide-slate-800">
        {forms.map(f => (
          <div key={f.ref} className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/30 group">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                <Icon name="description" size="sm" className="text-primary"/>
              </div>
              <div>
                <p className="font-semibold text-sm text-slate-900 dark:text-white">{f.name}</p>
                <p className="text-xs text-slate-400">{f.ref} · {f.type}</p>
              </div>
            </div>
            {f.isInternal ? (
              <a href={f.url} download className="btn-primary text-xs">
                <Icon name="download" size="sm"/>Download Template
              </a>
            ) : (
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="btn-secondary text-xs">
                <Icon name="open_in_new" size="sm"/>Open on GRA.gov.gh
              </a>
            )}
          </div>
        ))}
      </div>

      {/* Tax Rates Quick Reference — from DB */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-900 dark:text-white">Quick Reference — {YEAR} GRA Rates</h3>
          {loading && <span className="text-xs text-slate-400 animate-pulse">Loading rates...</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800 rounded-xl">
              <tr>
                <th className="table-header">Tax Type</th>
                <th className="table-header">Rate</th>
                <th className="table-header">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rateRows.map(([t,r,n]) => (
                <tr key={String(t)} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="table-cell font-semibold">{t}</td>
                  <td className="table-cell font-extrabold text-primary">{r}</td>
                  <td className="table-cell text-slate-500">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400 mt-3">
          {rates.length > 0 ? `${rates.length} rates loaded from database. Update in Admin → Tax Rates Manager.` : 'Using default rates. Connect to database to load live rates.'}
        </p>
      </div>

      {/* GRA Notices */}
      <div>
        <h2 className="font-bold text-slate-900 dark:text-white mb-4">GRA Notices & Updates</h2>
        <div className="space-y-3">
          {notices.map(n => (
            <a key={n.title} href={n.url} target="_blank" rel="noopener noreferrer"
              className="card p-4 flex items-center justify-between gap-4 hover:shadow-md transition-all block group">
              <div className="flex items-start gap-3">
                {n.urgent && <span className="w-2 h-2 bg-red-500 rounded-full mt-1.5 flex-shrink-0 animate-pulse"/>}
                <div>
                  <p className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-primary transition-colors">{n.title}</p>
                  <p className="text-xs text-slate-400">{n.type} · Visit GRA website for latest</p>
                </div>
              </div>
              <span className="text-xs text-primary font-semibold flex items-center gap-1 flex-shrink-0">
                Visit GRA <Icon name="open_in_new" size="sm"/>
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  )
}
export default FormsPage
