import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { useAppSelector } from '../../../store'
import { StatCard, Icon } from '../../../components/ui'
import { formatCurrency, formatDate } from '../../../utils/helpers'
import { transactionApi, taxApi, notificationApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface TxnType { id: string; description: string; amount: number; type: string; date: string; category: string }
interface NotifType { id: string; title: string; message: string; type: string; is_read: boolean; action_url?: string; action_label?: string; created_at: string }

const DashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAppSelector(s => s.auth)
  const [txns, setTxns] = useState<TxnType[]>([])
  const [notifs, setNotifs] = useState<NotifType[]>([])
  const [loading, setLoading] = useState(true)
  const [aiInput, setAiInput] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [txData, notifData] = await Promise.allSettled([
          transactionApi.list({ limit: 5 }) as Promise<TxnType[]>,
          notificationApi.list() as Promise<NotifType[]>,
        ])
        if (txData.status === 'fulfilled') setTxns(Array.isArray(txData.value) ? txData.value : [])
        if (notifData.status === 'fulfilled') setNotifs(Array.isArray(notifData.value) ? notifData.value.slice(0, 5) : [])
      } catch { /* non-critical */ }
      setLoading(false)
    }
    load()
  }, [])

  // Compute stats from real txns
  const totalIncome = txns.filter(t => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0)
  const totalExpenses = txns.filter(t => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0)

  // Chart: group by month from real txns (last 6 months)
  const chartData = (() => {
    const months: Record<string, { revenue: number; expenses: number }> = {}
    txns.forEach(t => {
      const m = new Date(t.date).toLocaleDateString('en-GH', { month: 'short' })
      if (!months[m]) months[m] = { revenue: 0, expenses: 0 }
      if (t.type === 'INCOME') months[m].revenue += t.amount
      if (t.type === 'EXPENSE') months[m].expenses += t.amount
    })
    return Object.entries(months).slice(-6).map(([month, v]) => ({ month, ...v }))
  })()

  const score = 87
  const r = 54, circ = 2 * Math.PI * r, dashOff = circ - (score / 100) * circ

  const unreadNotifs = notifs.filter(n => !n.is_read)

  const markNotifRead = async (id: string) => {
    try {
      await notificationApi.markRead(id)
      setNotifs(p => p.map(n => n.id === id ? { ...n, is_read: true } : n))
    } catch { /* silent */ }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Welcome, {user?.full_name?.split(' ')[0] || 'User'} 👋</h1>
          <p className="page-subtitle">
            {user?.plan && user.plan !== 'free' ? (
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full" />
                {user.plan.charAt(0).toUpperCase() + user.plan.slice(1)} Plan Active
              </span>
            ) : 'Your tax and financial overview'}
          </p>
        </div>
        <div className="flex gap-3">
          <button className="btn-secondary" onClick={() => navigate('/accounting')}>
            <Icon name="add" size="sm" />Add Transaction
          </button>
          <button className="btn-primary" onClick={() => navigate('/tax')}>
            <Icon name="calculate" size="sm" />Tax Engine
          </button>
        </div>
      </div>

      {/* Plan upgrade banner for free users */}
      {(!user?.plan || user.plan === 'free') && (
        <div className="bg-gradient-to-r from-primary/10 to-violet-500/10 border border-primary/20 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <span className="material-symbols-outlined text-primary">rocket_launch</span>
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-sm">Unlock AI Tax Assistant & More</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Upgrade to Freelancer plan from GH₵ 49/month</p>
            </div>
          </div>
          <button onClick={() => navigate('/subscription')} className="btn-primary flex-shrink-0 text-xs px-4 py-2">
            Upgrade Now
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Income" value={loading ? '...' : formatCurrency(totalIncome)} icon="trending_up" change="+12.5%" positive color="text-green-600" />
        <StatCard label="Total Expenses" value={loading ? '...' : formatCurrency(totalExpenses)} icon="trending_down" change="-3.2%" positive={false} color="text-red-500" />
        <StatCard label="Tax Liability" value={loading ? '...' : formatCurrency(totalIncome * 0.15)} icon="receipt" change="+8.1%" positive={false} color="text-amber-600" />
        <StatCard label="Net Balance" value={loading ? '...' : formatCurrency(totalIncome - totalExpenses)} icon="account_balance_wallet" color="text-primary" />
      </div>

      {/* Chart + Score */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 dark:text-white">Revenue vs Expenses</h3>
            <button className="text-xs text-primary font-semibold hover:underline" onClick={() => navigate('/reports')}>Full Report →</button>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₵${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="revenue" fill="#135bec" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expenses" fill="#e2e8f0" radius={[4, 4, 0, 0]} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-slate-400">
              <Icon name="bar_chart" size="xl" className="mb-3 opacity-30" />
              <p className="font-semibold">No transaction data yet</p>
              <button className="btn-primary mt-4 text-xs" onClick={() => navigate('/accounting')}>Add Your First Transaction</button>
            </div>
          )}
        </div>

        <div className="card p-6 flex flex-col items-center">
          <h3 className="font-bold mb-4 self-start text-slate-900 dark:text-white">Compliance Score</h3>
          <div className="relative mb-3">
            <svg width="140" height="140" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
              <circle cx="70" cy="70" r={r} fill="none" stroke="#d97706" strokeWidth="10"
                strokeDasharray={circ} strokeDashoffset={dashOff} strokeLinecap="round" transform="rotate(-90 70 70)" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-amber-600">{score}</span>
              <span className="text-xs text-slate-400">/ 100</span>
            </div>
          </div>
          <span className="badge-warning mb-4">Good Standing</span>
          <div className="w-full space-y-2">
            {[{ l: 'VAT Returns', ok: true }, { l: 'CIT Installment', ok: false }, { l: 'PAYE Filing', ok: true }, { l: 'WHT Certs', ok: false }].map(i => (
              <div key={i.l} className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">{i.l}</span>
                <Icon name={i.ok ? 'check_circle' : 'warning'} size="sm" className={i.ok ? 'text-green-500' : 'text-amber-500'} filled />
              </div>
            ))}
          </div>
          <button className="btn-secondary w-full mt-4 text-xs" onClick={() => navigate('/health')}>
            <Icon name="health_and_safety" size="sm" />Full Health Check
          </button>
        </div>
      </div>

      {/* Transactions + Notifications */}
      <div className="grid xl:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 dark:text-white">Recent Transactions</h3>
            <button className="text-xs text-primary font-semibold hover:underline" onClick={() => navigate('/accounting')}>View All →</button>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />)}
            </div>
          ) : txns.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <Icon name="receipt_long" size="xl" className="block mx-auto mb-3 opacity-40" />
              <p className="font-semibold mb-1">No transactions yet</p>
              <button className="btn-primary mt-3 text-xs mx-auto" onClick={() => navigate('/accounting')}>
                Add Transaction
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {txns.slice(0, 5).map(t => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${t.type === 'INCOME' ? 'bg-green-50 dark:bg-green-500/10' : 'bg-red-50 dark:bg-red-500/10'}`}>
                      <Icon name={t.type === 'INCOME' ? 'trending_up' : 'trending_down'} size="sm" className={t.type === 'INCOME' ? 'text-green-600' : 'text-red-500'} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-tight">{t.description}</p>
                      <p className="text-xs text-slate-400">{formatDate(t.date)}</p>
                    </div>
                  </div>
                  <span className={`font-bold text-sm ${t.type === 'INCOME' ? 'text-green-600' : 'text-red-500'}`}>
                    {t.type === 'INCOME' ? '+' : '-'}{formatCurrency(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Notifications */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Notifications
              {unreadNotifs.length > 0 && <span className="badge-danger text-xs">{unreadNotifs.length}</span>}
            </h3>
            <button className="text-xs text-primary font-semibold hover:underline" onClick={() => navigate('/notifications')}>View All →</button>
          </div>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-12 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />)}
            </div>
          ) : notifs.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <Icon name="notifications_off" size="xl" className="block mx-auto mb-3 opacity-40" />
              <p className="font-semibold">No notifications yet</p>
              <p className="text-sm mt-1">Tax deadline reminders will appear here</p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifs.map(n => (
                <div key={n.id} className={`flex gap-3 p-3 rounded-xl cursor-pointer transition-colors ${!n.is_read ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                  onClick={() => { markNotifRead(n.id); if (n.action_url) navigate(n.action_url) }}>
                  <span className={`material-symbols-outlined text-sm mt-0.5 flex-shrink-0 filled ${({ info: 'text-blue-500', warning: 'text-amber-500', error: 'text-red-500', success: 'text-green-500' } as Record<string, string>)[n.type] || 'text-blue-500'}`}>
                    {({ info: 'info', warning: 'warning', error: 'error', success: 'check_circle' } as Record<string, string>)[n.type] || 'info'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold leading-tight ${!n.is_read ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>{n.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed line-clamp-2">{n.message}</p>
                  </div>
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h3 className="font-bold text-slate-900 dark:text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: 'percent', label: 'File VAT Return', path: '/vat', color: 'bg-blue-50 dark:bg-blue-500/10 text-blue-600' },
            { icon: 'people', label: 'Run Payroll', path: '/paye', color: 'bg-violet-50 dark:bg-violet-500/10 text-violet-600' },
            { icon: 'upload_file', label: 'Upload Document', path: '/documents', color: 'bg-amber-50 dark:bg-amber-500/10 text-amber-600' },
            { icon: 'smart_toy', label: 'Ask TaxMate AI', path: '/ai/consultant', color: 'bg-green-50 dark:bg-green-500/10 text-green-600' },
          ].map(a => (
            <button key={a.label} onClick={() => navigate(a.path)}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:shadow-md transition-all group">
              <div className={`w-12 h-12 rounded-xl ${a.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                <span className="material-symbols-outlined text-xl">{a.icon}</span>
              </div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 text-center leading-tight">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
