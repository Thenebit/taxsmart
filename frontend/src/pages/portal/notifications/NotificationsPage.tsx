import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../../../components/ui'
import { notificationApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface Notif {
  id: string; title: string; message: string; type: string
  is_read: boolean; created_at: string; action_label?: string; action_url?: string
}

const typeIcon = (t: string) => ({ info: 'info', warning: 'warning', error: 'error', success: 'check_circle', tax: 'receipt_long' }[t] || 'info')
const typeColor = (t: string) => ({ info: 'text-blue-500', warning: 'text-amber-500', error: 'text-red-500', success: 'text-green-500', tax: 'text-primary' }[t] || 'text-blue-500')

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate()
  const [notifs, setNotifs] = useState<Notif[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const load = async () => {
    setLoading(true)
    try {
      const data = await notificationApi.list() as Notif[]
      setNotifs(data)
    } catch {
      toast.error('Could not load notifications')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const markRead = async (id: string) => {
    try {
      await notificationApi.markRead(id)
      setNotifs(p => p.map(n => n.id === id ? { ...n, is_read: true } : n))
    } catch { toast.error('Failed to mark as read') }
  }

  const markAll = async () => {
    try {
      await notificationApi.markAllRead()
      setNotifs(p => p.map(n => ({ ...n, is_read: true })))
      toast.success('All notifications marked as read')
    } catch { toast.error('Failed') }
  }

  const remove = async (id: string) => {
    try {
      await notificationApi.delete(id)
      setNotifs(p => p.filter(n => n.id !== id))
      toast.success('Notification removed')
    } catch { toast.error('Failed to delete') }
  }

  const displayed = filter === 'unread' ? notifs.filter(n => !n.is_read) : notifs
  const unreadCount = notifs.filter(n => !n.is_read).length

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-slate-500">Loading notifications...</p>
      </div>
    </div>
  )

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
            <button onClick={() => setFilter('all')} className={`px-4 py-2 text-sm font-semibold transition-colors ${filter === 'all' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>All ({notifs.length})</button>
            <button onClick={() => setFilter('unread')} className={`px-4 py-2 text-sm font-semibold transition-colors ${filter === 'unread' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>Unread ({unreadCount})</button>
          </div>
          {unreadCount > 0 && (
            <button className="btn-secondary text-sm" onClick={markAll}>
              <Icon name="done_all" size="sm" />Mark All Read
            </button>
          )}
          <button className="btn-secondary text-sm" onClick={load}>
            <Icon name="refresh" size="sm" />
          </button>
        </div>
      </div>

      <div className="card divide-y divide-slate-100 dark:divide-slate-800">
        {displayed.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <Icon name="notifications_off" size="xl" className="block mx-auto mb-3" />
            <p className="font-semibold text-lg mb-1">No {filter === 'unread' ? 'unread ' : ''}notifications</p>
            <p className="text-sm">You're all caught up! We'll notify you of important tax deadlines and updates.</p>
          </div>
        ) : displayed.map(n => (
          <div key={n.id} className={`p-5 flex gap-4 transition-colors group ${!n.is_read ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'}`}>
            <div className={`mt-0.5 flex-shrink-0 ${typeColor(n.type)}`}>
              <Icon name={typeIcon(n.type)} size="sm" filled />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className={`font-semibold text-sm ${!n.is_read ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>{n.title}</p>
                {!n.is_read && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />}
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{n.message}</p>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <span className="text-xs text-slate-400">
                  {new Date(n.created_at).toLocaleDateString('en-GH', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
                {n.action_label && n.action_url && (
                  <button className="text-xs text-primary font-semibold hover:underline"
                    onClick={() => { markRead(n.id); navigate(n.action_url!) }}>
                    {n.action_label} →
                  </button>
                )}
                {!n.is_read && (
                  <button className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300" onClick={() => markRead(n.id)}>
                    Mark read
                  </button>
                )}
                <button className="text-xs text-slate-400 hover:text-red-500 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => remove(n.id)}>
                  <Icon name="close" size="sm" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default NotificationsPage
