import React, { useState, useEffect } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { StatCard, Icon } from '../../../components/ui'
import { formatCurrency } from '../../../utils/helpers'
import { adminApi } from '../../../services/api'

type Period = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'

interface RevenueData {
  total_revenue: number
  total_subscriptions: number
  active_subscriptions: number
  mrr: number
  arr: number
  period_data: { label: string; revenue: number; subscriptions: number }[]
  plan_breakdown: { plan: string; revenue: number; users: number }[]
  growth_rate: number
}

const AdminRevenueStats: React.FC = () => {
  const [data, setData] = useState<RevenueData | null>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<Period>('monthly')

  useEffect(() => {
    setLoading(true)
    adminApi.revenueStats(period)
      .then((d: unknown) => setData(d as RevenueData))
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [period])

  const periods: { key: Period; label: string }[] = [
    { key: 'daily', label: 'Daily' },
    { key: 'weekly', label: 'Weekly' },
    { key: 'monthly', label: 'Monthly' },
    { key: 'quarterly', label: 'Quarterly' },
    { key: 'yearly', label: 'Yearly' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Revenue Statistics</h1>
          <p className="page-subtitle">Real revenue data from Paystack subscriptions</p>
        </div>
        <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
          {periods.map(p => (
            <button key={p.key} onClick={() => setPeriod(p.key)}
              className={`px-4 py-2 text-xs font-semibold transition-colors ${period === p.key ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-24 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse"/>)}
        </div>
      ) : !data || (data.total_revenue === 0 && data.total_subscriptions === 0) ? (
        <div className="card p-12 text-center">
          <span className="material-symbols-outlined text-4xl text-slate-300 block mb-4">payments</span>
          <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">No Revenue Data Yet</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto mb-4">
            Revenue statistics will appear here once users subscribe to paid plans. Make sure your Paystack keys are configured in the .env file.
          </p>
          <div className="inline-flex items-center gap-2 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
            <span className="material-symbols-outlined text-sm">key</span>
            Add PAYSTACK_SECRET_KEY to .env to enable payment processing
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Revenue" value={formatCurrency(data.total_revenue)} icon="payments" color="text-green-600"/>
            <StatCard label="MRR" value={formatCurrency(data.mrr)} icon="trending_up" color="text-primary"/>
            <StatCard label="ARR" value={formatCurrency(data.arr)} icon="star" color="text-amber-600"/>
            <StatCard label="Active Subscriptions" value={data.active_subscriptions} icon="people" color="text-violet-600"/>
          </div>

          {data.period_data && data.period_data.length > 0 && (
            <div className="card p-6">
              <h3 className="font-bold mb-4 text-slate-900 dark:text-white capitalize">{period} Revenue</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.period_data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                  <XAxis dataKey="label" tick={{ fontSize: 12 }}/>
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₵${(v/1000).toFixed(0)}k`}/>
                  <Tooltip formatter={(v: number) => formatCurrency(v)}/>
                  <Bar dataKey="revenue" fill="#135bec" radius={[4,4,0,0]} name="Revenue"/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {data.plan_breakdown && data.plan_breakdown.length > 0 && (
            <div className="card p-6">
              <h3 className="font-bold mb-4 text-slate-900 dark:text-white">Revenue by Plan</h3>
              <div className="space-y-3">
                {data.plan_breakdown.map(p => {
                  const pct = data.total_revenue > 0 ? Math.round((p.revenue / data.total_revenue) * 100) : 0
                  return (
                    <div key={p.plan}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">{p.plan}</span>
                        <span className="text-slate-500">{formatCurrency(p.revenue)} ({pct}%) · {p.users} users</span>
                      </div>
                      <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }}/>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
export default AdminRevenueStats
