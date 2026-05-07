import React from 'react'
import { Icon } from '../../../components/ui'
import { useTaxRates } from '../../../hooks/useTaxRates'

const YEAR = new Date().getFullYear()

const topics = [
  { title: `Understanding VAT in Ghana ${YEAR}`, cat: 'VAT', icon: 'receipt_long',
    desc: `Standard rate 15% + NHIL 2.5% + GETFund 2.5%. Who must register, filing deadlines and how to claim input VAT under GRA ${YEAR} guidelines.`,
    url: 'https://gra.gov.gh/vat/', duration: '10 min' },
  { title: 'PAYE Tax Bands Explained', cat: 'PAYE', icon: 'people',
    desc: `Ghana income tax bands from 0% to 35%. How to compute monthly PAYE deductions for employees per current GRA tables.`,
    url: 'https://gra.gov.gh/personal-income-tax/', duration: '8 min' },
  { title: 'Corporate Income Tax (CIT) Guide', cat: 'CIT', icon: 'account_balance',
    desc: 'CIT at 25% for standard companies. Calculate chargeable income, allowable deductions, quarterly installments and file on DT0103.',
    url: 'https://gra.gov.gh/income-tax/', duration: '15 min' },
  { title: 'Withholding Tax (WHT)', cat: 'WHT', icon: 'description',
    desc: 'When to withhold, applicable rates (3%–20%), how to issue WHT certificates and remit to GRA monthly.',
    url: 'https://gra.gov.gh/withholding-tax/', duration: '12 min' },
  { title: 'SSNIT Contributions Guide', cat: 'SSNIT', icon: 'security',
    desc: 'Employer (13%) and employee (5.5%) contributions. Register employees, monthly remittance and Tier 2 pension obligations.',
    url: 'https://ssnit.org.gh', duration: '7 min' },
  { title: 'GRA Filing Deadlines & Procedures', cat: 'Compliance', icon: 'calendar_month',
    desc: 'Monthly PAYE (14th), quarterly VAT (last day of following month), annual CIT. All deadlines and GRA filing procedures.',
    url: 'https://gra.gov.gh', duration: '5 min' },
  { title: 'GRA Taxpayer Portal Guide', cat: 'Filing', icon: 'computer',
    desc: 'Step-by-step guide to using the GRA Taxpayer Portal for online filing, payment and correspondence.',
    url: 'https://taxpayerportal.gra.gov.gh', duration: '6 min' },
  { title: 'Tax Incentives & Exemptions', cat: 'Planning', icon: 'savings',
    desc: 'Available tax exemptions for agriculture, manufacturing, ICT and priority sectors under Ghana law.',
    url: 'https://gra.gov.gh', duration: '9 min' },
]

const catColor = (c: string) => ({ VAT: 'badge-info', PAYE: 'badge-warning', CIT: 'badge-primary', WHT: 'badge-neutral', SSNIT: 'badge-success', Compliance: 'badge-danger', Filing: 'badge-info', Planning: 'badge-success' }[c] || 'badge-neutral')

const EducationPage: React.FC = () => {
  const { rates } = useTaxRates()
  const vatRate = rates.find(r => r.key === 'vat_standard')?.rate || 15
  const citRate = rates.find(r => r.key === 'cit_standard')?.rate || 25
  const whtDiv  = rates.find(r => r.key === 'wht_dividends')?.rate || 8
  const ssnitEmp = rates.find(r => r.key === 'ssnit_employee')?.rate || 5.5
  const ssnitEmpr = rates.find(r => r.key === 'ssnit_employer')?.rate || 13

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Tax Education Centre</h1>
        <p className="page-subtitle">Ghana tax guides and GRA resources — {YEAR}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {topics.map(t => (
          <a key={t.title} href={t.url} target="_blank" rel="noopener noreferrer"
            className="card p-5 hover:shadow-md hover:border-primary/30 transition-all block group">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary transition-colors flex-shrink-0">
                <Icon name={t.icon} size="sm" className="text-primary group-hover:text-white"/>
              </div>
              <span className={catColor(t.cat)}>{t.cat}</span>
            </div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm mb-2 group-hover:text-primary transition-colors leading-tight">{t.title}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">{t.desc}</p>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1"><Icon name="schedule" size="sm"/>{t.duration}</span>
              <span className="flex items-center gap-1 text-primary font-semibold">GRA.gov.gh <Icon name="open_in_new" size="sm"/></span>
            </div>
          </a>
        ))}
      </div>

      {/* Live rate reference */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-900 dark:text-white">Key Rates — {YEAR}</h3>
          <span className="text-xs text-primary font-semibold">{rates.length > 0 ? 'Live from database' : 'Defaults shown'}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            ['VAT', `${vatRate}%`],
            ['CIT', `${citRate}%`],
            ['WHT Dividends', `${whtDiv}%`],
            ['SSNIT Employee', `${ssnitEmp}%`],
            ['SSNIT Employer', `${ssnitEmpr}%`],
          ].map(([l, v]) => (
            <div key={String(l)} className="bg-primary/5 dark:bg-primary/10 rounded-xl p-3 text-center">
              <p className="text-lg font-black text-primary">{v}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{l}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
export default EducationPage
