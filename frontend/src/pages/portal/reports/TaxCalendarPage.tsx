import React, { useState, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { useNavigate } from 'react-router-dom'

const typeIcon: Record<string, string> = { VAT: 'receipt_long', CIT: 'account_balance', PAYE: 'people', WHT: 'description', SSNIT: 'security' }
const typeBadge: Record<string, string> = { VAT: 'badge-info', CIT: 'badge-primary', PAYE: 'badge-warning', WHT: 'badge-neutral', SSNIT: 'badge-success' }

const TaxCalendarPage: React.FC = () => {
  const navigate = useNavigate()
  const [events, setEvents] = useState<any[]>([])

  useEffect(() => {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth()
    const computed = [
      // PAYE — 14th of following month
      { title: `PAYE ${now.toLocaleString('default',{month:'long'})} ${y}`, due: new Date(y,m+1,14).toISOString().slice(0,10), type: 'PAYE', path: '/paye', priority: 'high' },
      // VAT — last day of following month (quarterly)
      { title: `VAT Q${Math.ceil((m+1)/3)} ${y}`, due: new Date(y, Math.ceil((m+1)/3)*3, 0).toISOString().slice(0,10), type: 'VAT', path: '/vat', priority: 'high' },
      // CIT quarterly installment
      { title: `CIT Q${Math.ceil((m+1)/3)} Installment`, due: new Date(y, Math.ceil((m+1)/3)*3-1, 30).toISOString().slice(0,10), type: 'CIT', path: '/cit', priority: 'medium' },
      // WHT — 15th of following month
      { title: `WHT Monthly Return`, due: new Date(y,m+1,15).toISOString().slice(0,10), type: 'WHT', path: '/wht', priority: 'medium' },
      // SSNIT — last working day of month
      { title: `SSNIT Monthly`, due: new Date(y,m+1,0).toISOString().slice(0,10), type: 'SSNIT', path: '/paye', priority: 'medium' },
    ].map(e => {
      const due = new Date(e.due)
      const days = Math.ceil((due.getTime() - now.getTime()) / 86400000)
      return { ...e, days }
    }).sort((a, b) => a.days - b.days)
    setEvents(computed)
  }, [])

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Tax Calendar</h1><p className="page-subtitle">Upcoming GRA filing deadlines — auto-computed from GRA filing schedule</p></div>
      <div className="grid gap-4">
        {events.map((e, i) => (
          <div key={i} className={`card p-5 flex items-center justify-between gap-4 border-l-4 ${e.days < 0 ? 'border-red-500' : e.days <= 7 ? 'border-amber-500' : 'border-slate-200 dark:border-slate-700'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${e.days < 0 ? 'bg-red-50 dark:bg-red-500/10' : e.days <= 7 ? 'bg-amber-50 dark:bg-amber-500/10' : 'bg-slate-50 dark:bg-slate-800'}`}>
                <Icon name={typeIcon[e.type] || 'event'} size="sm" className={e.days < 0 ? 'text-red-500' : e.days <= 7 ? 'text-amber-500' : 'text-slate-500'}/>
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{e.title}</p>
                <p className="text-sm text-slate-500">Due: {new Date(e.due).toLocaleDateString('en-GH', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className={`text-2xl font-black ${e.days < 0 ? 'text-red-500' : e.days <= 7 ? 'text-amber-500' : 'text-primary'}`}>{Math.abs(e.days)}</p>
                <p className="text-xs text-slate-400">{e.days < 0 ? 'days overdue' : e.days === 0 ? 'due today' : 'days left'}</p>
              </div>
              <span className={typeBadge[e.type] || 'badge-neutral'}>{e.type}</span>
              <button className="btn-primary text-xs" onClick={() => navigate(e.path)}>
                {e.days < 0 ? 'File Now' : 'Open'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
export default TaxCalendarPage
