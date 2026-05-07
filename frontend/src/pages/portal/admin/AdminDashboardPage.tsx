import React, { useState, useEffect } from 'react'
import { StatCard, Icon } from '../../../components/ui'
import { formatCurrency } from '../../../utils/helpers'
import { adminApi } from '../../../services/api'

interface Stats { total_users: number; active_users: number; total_businesses: number; total_revenue_ghs: number; plan_distribution?: Record<string, number>; recent_signups?: number }

const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi.stats().then((d: any) => setStats(d)).catch(() => setStats({ total_users: 0, active_users: 0, total_businesses: 0, total_revenue_ghs: 0 })).finally(() => setLoading(false))
  }, [])

  const planDist = stats?.plan_distribution ? Object.entries(stats.plan_distribution) : []

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Platform Overview</h1><p className="page-subtitle">Live metrics from your database</p></div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4">{[1,2,3,4].map(i => <div key={i} className="h-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"/>)}</div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Users" value={stats?.total_users ?? 0} icon="people" color="text-primary"/>
          <StatCard label="Active Businesses" value={stats?.total_businesses ?? 0} icon="business" color="text-green-600"/>
          <StatCard label="Revenue (GHS)" value={formatCurrency(stats?.total_revenue_ghs ?? 0)} icon="payments" color="text-amber-600"/>
          <StatCard label="Recent Signups" value={stats?.recent_signups ?? 0} icon="person_add" color="text-violet-600"/>
        </div>
      )}

      {planDist.length > 0 && (
        <div className="card p-6">
          <h3 className="font-bold mb-4 text-slate-900 dark:text-white">Plan Distribution</h3>
          <div className="space-y-3">
            {planDist.map(([plan, count]) => {
              const total = planDist.reduce((s, [, c]) => s + (c as number), 0)
              const pct = total > 0 ? Math.round((count as number / total) * 100) : 0
              return (
                <div key={plan}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">{plan}</span>
                    <span className="text-slate-500">{count as number} users ({pct}%)</span>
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

      {!loading && planDist.length === 0 && (
        <div className="card p-10 text-center text-slate-400">
          <Icon name="bar_chart" size="xl" className="block mx-auto mb-3 opacity-30"/>
          <p className="font-semibold">No analytics data yet</p>
          <p className="text-sm mt-1">Statistics will appear as users register and subscribe</p>
        </div>
      )}
    </div>
  )
}
export default AdminDashboardPage
