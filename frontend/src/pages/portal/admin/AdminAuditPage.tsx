import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Icon } from '../../../components/ui'
import { adminApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface LogEntry {
  id: string
  actor_email: string
  actor_role: string
  action: string
  resource_type: string
  resource_id?: string
  ip_address?: string
  status: string
  details?: Record<string, unknown>
  created_at: string
}

const ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Signed In',
  'auth.login_failed': 'Failed Login Attempt',
  'auth.logout': 'Signed Out',
  'auth.register': 'Registered Account',
  'auth.password_reset_requested': 'Password Reset Requested',
  'transaction.created': 'Added Transaction',
  'transaction.deleted': 'Deleted Transaction',
  'tax_filing.submitted': 'Filed Tax Return',
  'document.uploaded': 'Uploaded Document',
  'document.deleted': 'Deleted Document',
  'payment.initiated': 'Initiated Payment',
  'employee.created': 'Added Employee',
  'employee.deleted': 'Removed Employee',
  'admin.user_created': 'Created Admin User',
  'admin.user_updated': 'Updated User',
  'admin.user_status_changed': 'Changed User Status',
  'admin.cms_updated': 'Updated CMS Content',
  'admin.policy_updated': 'Updated Policy',
  'admin.notification_sent': 'Sent Notification',
}

const STATUS_STYLE: Record<string, string> = {
  success: 'text-green-600 dark:text-green-400',
  failure: 'text-red-500 dark:text-red-400',
}
const STATUS_ICON: Record<string, string> = {
  success: 'check_circle',
  failure: 'cancel',
}
const ACTION_COLOR = (a: string) => {
  if (a.includes('failed') || a.includes('failure')) return 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400'
  if (a.includes('login') || a.includes('register') || a.includes('logout')) return 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400'
  if (a.includes('admin')) return 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400'
  if (a.includes('payment')) return 'bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400'
  return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
}

const AdminAuditPage: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [liveMode, setLiveMode] = useState(false)
  const [selLog, setSelLog] = useState<LogEntry | null>(null)
  const [filter, setFilter] = useState({ search: '', action: '', status: '', role: '' })
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const PER_PAGE = 50

  const fetchLogs = useCallback(async () => {
    try {
      const params: Record<string, unknown> = { page, limit: PER_PAGE }
      if (filter.search) params.search = filter.search
      if (filter.action) params.action = filter.action
      if (filter.status) params.status = filter.status
      if (filter.role) params.actor_role = filter.role
      const data = await adminApi.auditLogs(params) as { items?: LogEntry[]; total?: number } | LogEntry[]
      if (Array.isArray(data)) {
        setLogs(data as LogEntry[])
        setTotal((data as LogEntry[]).length)
      } else if (data && 'items' in data) {
        setLogs(data.items || [])
        setTotal(data.total || 0)
      }
    } catch {
      toast.error('Could not load audit logs')
    } finally {
      setLoading(false)
    }
  }, [page, filter])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  useEffect(() => {
    if (liveMode) {
      intervalRef.current = setInterval(fetchLogs, 5000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [liveMode, fetchLogs])

  const verifyChain = async () => {
    try {
      const res = await adminApi.verifyChain() as { valid: boolean; total: number; tampered: number; message: string }
      if (res.valid) toast.success(`✓ Chain verified — ${res.total} entries, no tampering detected`)
      else toast.error(`⚠ ${res.message}`)
    } catch { toast.error('Chain verification failed') }
  }

  const totalPages = Math.ceil(total / PER_PAGE)
  const failedLogins = logs.filter(l => l.action === 'auth.login_failed').length
  const failures = logs.filter(l => l.status === 'failure').length

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Audit Logs</h1>
          <p className="page-subtitle">Tamper-evident log of every action on the platform</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <label className="flex items-center gap-2 cursor-pointer">
            <div className={`w-10 h-6 rounded-full transition-colors ${liveMode ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'} relative`}
              onClick={() => setLiveMode(p => !p)}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${liveMode ? 'left-5' : 'left-1'}`} />
            </div>
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">Live</span>
          </label>
          <button className="btn-secondary text-xs" onClick={fetchLogs}>
            <Icon name="refresh" size="sm" />Refresh
          </button>
          <button className="btn-secondary text-xs" onClick={verifyChain}>
            <Icon name="verified_user" size="sm" />Verify Chain
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-black text-slate-900 dark:text-white">{total}</p>
          <p className="text-xs text-slate-500 mt-1">Total Events</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-black text-red-500">{failures}</p>
          <p className="text-xs text-slate-500 mt-1">Failures (this page)</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-black text-amber-500">{failedLogins}</p>
          <p className="text-xs text-slate-500 mt-1">Failed Logins (this page)</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-5">
        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <label className="label">Search</label>
            <input className="input-field" placeholder="Email, IP, action..."
              value={filter.search} onChange={e => { setFilter(f => ({ ...f, search: e.target.value })); setPage(1) }} />
          </div>
          <div>
            <label className="label">Action</label>
            <select className="input-field" value={filter.action} onChange={e => { setFilter(f => ({ ...f, action: e.target.value })); setPage(1) }}>
              <option value="">All Actions</option>
              {Object.entries(ACTION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Outcome</label>
            <select className="input-field" value={filter.status} onChange={e => { setFilter(f => ({ ...f, status: e.target.value })); setPage(1) }}>
              <option value="">All Outcomes</option>
              <option value="success">Success</option>
              <option value="failure">Failure</option>
            </select>
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input-field" value={filter.role} onChange={e => { setFilter(f => ({ ...f, role: e.target.value })); setPage(1) }}>
              <option value="">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="accountant">Accountant</option>
              <option value="viewer">Viewer</option>
              <option value="business_owner">Business Owner</option>
              <option value="anonymous">Anonymous</option>
            </select>
          </div>
        </div>
      </div>

      {/* Log Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="table-header">Time</th>
                <th className="table-header">User</th>
                <th className="table-header">Role</th>
                <th className="table-header">Action</th>
                <th className="table-header">Resource</th>
                <th className="table-header">IP</th>
                <th className="table-header">Outcome</th>
                <th className="table-header w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan={8} className="py-12 text-center text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined animate-spin">autorenew</span>
                    Loading audit log...
                  </div>
                </td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={8} className="py-12 text-center text-slate-400">
                  <span className="material-symbols-outlined text-3xl block mb-2 opacity-40">security</span>
                  No audit events found
                </td></tr>
              ) : logs.map(l => (
                <tr key={l.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/30 cursor-pointer"
                  onClick={() => setSelLog(l)}>
                  <td className="table-cell text-xs text-slate-500 whitespace-nowrap">
                    {new Date(l.created_at).toLocaleDateString('en-GH', {
                      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                    })}
                  </td>
                  <td className="table-cell text-sm font-semibold max-w-[160px] truncate">
                    {l.actor_email || 'Anonymous'}
                  </td>
                  <td className="table-cell">
                    <span className="badge-neutral text-xs capitalize">
                      {(l.actor_role || 'unknown').replace('_', ' ')}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${ACTION_COLOR(l.action)}`}>
                      {ACTION_LABELS[l.action] || l.action}
                    </span>
                  </td>
                  <td className="table-cell text-xs text-slate-500">{l.resource_type || '—'}</td>
                  <td className="table-cell text-xs font-mono text-slate-400">{l.ip_address || '—'}</td>
                  <td className="table-cell">
                    <span className={`flex items-center gap-1 text-xs font-bold ${STATUS_STYLE[l.status] || 'text-slate-500'}`}>
                      <span className="material-symbols-outlined text-sm filled">
                        {STATUS_ICON[l.status] || 'info'}
                      </span>
                      {l.status === 'success' ? 'Success' : 'Failed'}
                    </span>
                  </td>
                  <td className="table-cell">
                    <Icon name="chevron_right" size="sm" className="text-slate-300" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Page {page} of {totalPages} · {total.toLocaleString()} total events
            </span>
            <div className="flex gap-2">
              <button className="btn-secondary text-xs py-1.5 px-3" disabled={page === 1}
                onClick={() => setPage(p => p - 1)}>
                <Icon name="chevron_left" size="sm" />Prev
              </button>
              <button className="btn-secondary text-xs py-1.5 px-3" disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}>
                Next<Icon name="chevron_right" size="sm" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail side drawer */}
      {selLog && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setSelLog(null)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative bg-white dark:bg-slate-900 w-full max-w-md h-full overflow-y-auto shadow-2xl p-6"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Event Details</h2>
              <button onClick={() => setSelLog(null)} className="btn-ghost p-1">
                <Icon name="close" size="sm" />
              </button>
            </div>

            {/* Status banner */}
            <div className={`rounded-xl p-4 mb-5 flex items-center gap-3 ${selLog.status === 'success' ? 'bg-green-50 dark:bg-green-500/10 border border-green-200 dark:border-green-500/30' : 'bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30'}`}>
              <span className={`material-symbols-outlined filled text-2xl ${selLog.status === 'success' ? 'text-green-500' : 'text-red-500'}`}>
                {selLog.status === 'success' ? 'check_circle' : 'cancel'}
              </span>
              <div>
                <p className={`font-black text-sm ${selLog.status === 'success' ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                  {selLog.status === 'success' ? 'Successful' : 'Failed'} — {ACTION_LABELS[selLog.action] || selLog.action}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(selLog.created_at).toLocaleString('en-GH')}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                ['Action', ACTION_LABELS[selLog.action] || selLog.action],
                ['User', selLog.actor_email || 'Anonymous'],
                ['Role', (selLog.actor_role || 'unknown').replace('_', ' ')],
                ['IP Address', selLog.ip_address || 'Unknown'],
                ['Resource Type', selLog.resource_type || '—'],
                ['Resource ID', selLog.resource_id || '—'],
                ['Timestamp', new Date(selLog.created_at).toLocaleString('en-GH')],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex justify-between items-start py-3 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-sm text-slate-500 flex-shrink-0 w-32">{label}</span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-white text-right break-all">{String(value)}</span>
                </div>
              ))}

              {selLog.details && Object.keys(selLog.details).length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">Technical Details</p>
                  <pre className="text-xs bg-slate-50 dark:bg-slate-800 p-4 rounded-xl overflow-x-auto text-slate-600 dark:text-slate-300 leading-relaxed">
                    {JSON.stringify(selLog.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminAuditPage
