import React, { useState, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { notificationApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface Stats { total: number; unread: number; read: number }

const AdminNotificationsPage: React.FC = () => {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title: '', message: '', type: 'info', target: 'all',
    action_url: '', action_label: '', plan_filter: ''
  })
  const [history, setHistory] = useState<{ title: string; target: string; count: number; at: string }[]>([])

  useEffect(() => {
    notificationApi.adminStats().then(d => setStats(d as Stats)).catch(() => {})
  }, [])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || !form.message.trim()) { toast.error('Title and message are required'); return }
    setLoading(true)
    try {
      const payload: Record<string, string> = {
        title: form.title, message: form.message, type: form.type, target: form.target
      }
      if (form.action_url) payload.action_url = form.action_url
      if (form.action_label) payload.action_label = form.action_label
      if (form.plan_filter && form.target === 'all') payload.plan_filter = form.plan_filter

      const res = await notificationApi.adminSend(payload) as { message: string; count: number }
      toast.success(res.message)
      setHistory(h => [{ title: form.title, target: form.target, count: res.count, at: new Date().toISOString() }, ...h.slice(0, 9)])
      setForm(f => ({ ...f, title: '', message: '', action_url: '', action_label: '' }))
      // Refresh stats
      notificationApi.adminStats().then(d => setStats(d as Stats)).catch(() => {})
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to send notification')
    } finally { setLoading(false) }
  }

  return (
    <div className="max-w-4xl space-y-6 animate-fade-in">
      <div><h1 className="page-title">Send Notifications</h1>
      <p className="page-subtitle">Broadcast messages to users — tax deadline reminders, product updates, promotional offers</p></div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-4">
          {[['Total Sent', stats.total, 'notifications', 'text-primary'], ['Unread', stats.unread, 'pending read', 'text-amber-600'], ['Read', stats.read, 'acknowledged', 'text-green-600']].map(([l, v, s, c]) => (
            <div key={String(l)} className="card p-5 text-center">
              <p className={`text-3xl font-black ${c}`}>{v}</p>
              <p className="font-bold text-slate-700 dark:text-slate-300 text-sm mt-1">{l}</p>
              <p className="text-xs text-slate-400">{s}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Compose */}
        <div className="card p-6">
          <h2 className="font-extrabold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
            <Icon name="send" size="sm" className="text-primary" />Compose Notification
          </h2>
          <form onSubmit={handleSend} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Send To</label>
                <select className="input-field" value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))}>
                  <option value="all">All Users</option>
                  <option value="plan:free">Free Plan Users</option>
                  <option value="plan:freelancer">Freelancer Users</option>
                  <option value="plan:pro">Pro Users</option>
                  <option value="plan:enterprise">Enterprise Users</option>
                </select>
              </div>
              <div>
                <label className="label">Type</label>
                <select className="input-field" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning</option>
                  <option value="error">Urgent / Error</option>
                  <option value="tax">Tax Deadline</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label">Title *</label>
              <input className="input-field" placeholder="e.g. VAT Return Deadline Reminder" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
            </div>
            <div>
              <label className="label">Message *</label>
              <textarea className="input-field resize-none" rows={4} placeholder="Your notification message..."
                value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Action Label</label>
                <input className="input-field" placeholder="e.g. File Now" value={form.action_label} onChange={e => setForm(f => ({ ...f, action_label: e.target.value }))} />
              </div>
              <div>
                <label className="label">Action URL</label>
                <input className="input-field" placeholder="e.g. /vat" value={form.action_url} onChange={e => setForm(f => ({ ...f, action_url: e.target.value }))} />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
              {loading ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span>Sending...</>
                : <><Icon name="send" size="sm" />Send Notification</>}
            </button>
          </form>
        </div>

        {/* Recent sends */}
        <div className="card p-6">
          <h2 className="font-extrabold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
            <Icon name="history" size="sm" className="text-primary" />Recent Broadcasts
          </h2>
          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Icon name="notifications_none" size="xl" className="block mx-auto mb-3 opacity-40" />
              <p className="font-semibold">No notifications sent yet</p>
              <p className="text-sm mt-1">Your broadcast history will appear here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((h, i) => (
                <div key={i} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{h.title}</p>
                    <span className="badge-success text-[10px] flex-shrink-0">{h.count} sent</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-slate-400">To: {h.target}</span>
                    <span className="text-xs text-slate-400">{new Date(h.at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tips */}
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-500/10 rounded-xl border border-blue-100 dark:border-blue-500/20">
            <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-2 flex items-center gap-1"><Icon name="lightbulb" size="sm" />Notification Tips</p>
            <ul className="text-xs text-blue-600 dark:text-blue-300 space-y-1">
              <li>• Use "Tax Deadline" type for GRA filing reminders</li>
              <li>• Add Action URL to link users directly to the feature</li>
              <li>• "Warning" and "Urgent" appear highlighted in red/amber</li>
              <li>• Target by plan to send upgrade prompts to Free users</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminNotificationsPage
