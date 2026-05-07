import React, { useState, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { formatDateTime } from '../../../utils/helpers'
import { adminApi } from '../../../services/api'
import toast from 'react-hot-toast'
interface Msg { id: string; name: string; email: string; subject: string; message: string; is_read: boolean; created_at: string }
const AdminContactPage: React.FC = () => {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [sel, setSel] = useState<Msg | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { adminApi.contactMessages().then((d: unknown) => { if (Array.isArray(d)) setMsgs(d) }).catch(() => {}).finally(() => setLoading(false)) }, [])
  const markRead = (id: string) => setMsgs(p => p.map(m => m.id === id ? { ...m, is_read: true } : m))
  const unread = msgs.filter(m => !m.is_read).length
  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Contact Messages</h1><p className="page-subtitle">{unread > 0 ? `${unread} unread messages` : 'All messages read'}</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" style={{ height: 'calc(100vh - 16rem)' }}>
        <div className="card overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm">{msgs.length} Total Messages</div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? <p className="p-6 text-center text-slate-400">Loading...</p>
              : msgs.length === 0 ? <p className="p-6 text-center text-slate-400">No messages yet. Connect backend to see contact form submissions.</p>
                : msgs.map(m => (
                  <div key={m.id} onClick={() => { setSel(m); markRead(m.id) }}
                    className={`p-4 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/30 ${sel?.id === m.id ? 'bg-primary/5 border-l-2 border-primary' : ''} ${!m.is_read ? 'bg-blue-50/50 dark:bg-blue-500/5' : ''}`}>
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-semibold text-sm">{m.name}</p>
                      {!m.is_read && <span className="w-2 h-2 bg-primary rounded-full" />}
                    </div>
                    <p className="text-xs text-slate-500">{m.email}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 truncate">{m.subject || m.message}</p>
                    <p className="text-xs text-slate-400 mt-1">{formatDateTime(m.created_at)}</p>
                  </div>
                ))}
          </div>
        </div>
        <div className="card flex flex-col">
          {!sel ? (
            <div className="flex-1 flex items-center justify-center text-slate-400">
              <div className="text-center"><Icon name="mail" size="xl" className="block mx-auto mb-3" /><p>Select a message to read</p></div>
            </div>
          ) : (
            <>
              <div className="p-5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div><p className="font-bold">{sel.name}</p><p className="text-sm text-slate-500">{sel.email}</p></div>
                  <p className="text-xs text-slate-400">{formatDateTime(sel.created_at)}</p>
                </div>
                {sel.subject && <p className="text-sm font-semibold mt-2">{sel.subject}</p>}
              </div>
              <div className="flex-1 overflow-y-auto p-5"><p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{sel.message}</p></div>
              <div className="p-5 border-t border-slate-100 dark:border-slate-800">
                <textarea className="input-field w-full h-20 resize-none mb-3" placeholder="Type your reply..." />
                <div className="flex gap-3">
                  <a href={`mailto:${sel.email}`} className="btn-primary text-sm flex-1 justify-center"><Icon name="reply" size="sm" />Reply via Email</a>
                  <button className="btn-secondary text-sm" onClick={() => toast('Marked as resolved')}><Icon name="done" size="sm" />Resolve</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
export default AdminContactPage
