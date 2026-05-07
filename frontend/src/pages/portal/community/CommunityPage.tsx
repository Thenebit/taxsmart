import React from 'react'
import { Icon } from '../../../components/ui'

const resources = [
  { title: 'GRA Taxpayer Portal', desc: 'File returns, check status and communicate with GRA directly', url: 'https://taxpayerportal.gra.gov.gh', icon: 'language' },
  { title: 'GRA Official Website', desc: 'Official Ghana Revenue Authority website — notices, forms, regulations', url: 'https://gra.gov.gh', icon: 'account_balance' },
  { title: 'SSNIT Portal', desc: 'Check contributions, manage employer SSNIT online', url: 'https://ssnit.org.gh', icon: 'security' },
  { title: 'Ghana Tax Laws (GIPC)', desc: 'Access Ghana\'s tax legislation and investment codes', url: 'https://gipc.gov.gh/incentives/tax/', icon: 'gavel' },
  { title: 'Income Tax Act, 2015', desc: 'Full text of the Ghana Income Tax Act (Act 896)', url: 'https://gra.gov.gh/income-tax/', icon: 'menu_book' },
  { title: 'VAT Act, 2013', desc: 'Value Added Tax Act — Act 870 with amendments', url: 'https://gra.gov.gh/vat/', icon: 'receipt_long' },
]
const forums = [
  { title: 'Ghana Tax Practitioners Forum', desc: 'Connect with certified tax practitioners across Ghana', members: '2,400+' },
  { title: 'SME Owners Network', desc: 'Business owners sharing tax compliance experiences', members: '5,100+' },
  { title: 'Accountants Ghana Hub', desc: 'Professional network for Ghanaian accountants', members: '3,800+' },
]
const CommunityPage: React.FC = () => (
  <div className="space-y-6 animate-fade-in">
    <div><h1 className="page-title">Community & Resources</h1><p className="page-subtitle">Official GRA resources, tax laws and professional networks for Ghana tax compliance</p></div>
    <div>
      <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2"><Icon name="link" size="sm" className="text-primary"/>Official Resources</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {resources.map(r => (
          <a key={r.title} href={r.url} target="_blank" rel="noopener noreferrer" className="card p-5 hover:shadow-md hover:border-primary/30 transition-all group block">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-primary group-hover:text-white transition-colors"><Icon name={r.icon} size="sm" className="text-primary group-hover:text-white"/></div>
              <div><p className="font-bold text-slate-900 dark:text-white text-sm mb-1 group-hover:text-primary transition-colors">{r.title}</p><p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{r.desc}</p></div>
            </div>
            <p className="text-xs text-primary font-semibold mt-3 flex items-center gap-1">Open site <Icon name="open_in_new" size="sm"/></p>
          </a>
        ))}
      </div>
    </div>
    <div>
      <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2"><Icon name="groups" size="sm" className="text-primary"/>Professional Networks</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        {forums.map(f => (
          <div key={f.title} className="card p-5">
            <p className="font-bold text-slate-900 dark:text-white mb-1">{f.title}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-3 leading-relaxed">{f.desc}</p>
            <span className="badge-neutral">{f.members} members</span>
          </div>
        ))}
      </div>
    </div>
    <div className="card p-6 bg-primary/5 dark:bg-primary/10 border-primary/20">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center flex-shrink-0"><Icon name="smart_toy" className="text-white"/></div>
        <div><p className="font-extrabold text-slate-900 dark:text-white text-lg mb-1">Ask TaxMate AI</p><p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-3">Get instant answers to Ghana tax questions from our AI consultant — trained exclusively on 2026 GRA regulations.</p><a href="/ai/consultant" className="btn-primary text-sm inline-flex"><Icon name="chat" size="sm"/>Open TaxMate</a></div>
      </div>
    </div>
  </div>
)
export default CommunityPage
