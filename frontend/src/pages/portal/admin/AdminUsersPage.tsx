import React, { useState, useEffect } from 'react'
import { Icon, Modal, Alert } from '../../../components/ui'
import { formatDate } from '../../../utils/helpers'
import { adminApi, notificationApi } from '../../../services/api'
import { useAppSelector } from '../../../store'
import toast from 'react-hot-toast'

interface AdminUser { id: string; email: string; full_name: string; role: string; is_active: boolean; created_at: string; plan?: string }

const roleColor = (r: string) => ({ super_admin: 'badge-danger', admin: 'badge-warning', business_owner: 'badge-info', accountant: 'badge-primary', viewer: 'badge-neutral' }[r] || 'badge-neutral')

const ROLES = [
  { value: 'admin', label: 'Admin', desc: 'Full platform management, cannot manage other admins' },
  { value: 'business_owner', label: 'Business Owner', desc: 'Standard user with full business access' },
  { value: 'accountant', label: 'Accountant', desc: 'Can manage accounting but not subscriptions' },
  { value: 'viewer', label: 'Viewer', desc: 'Read-only access to reports and dashboards' },
]

const AdminUsersPage: React.FC = () => {
  const { user: me } = useAppSelector(s => s.auth)
  const isSuperAdmin = (me?.role || '').toLowerCase() === 'super_admin'
  const [users, setUsers] = useState<AdminUser[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selUser, setSelUser] = useState<AdminUser | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showNotif, setShowNotif] = useState(false)
  const [newRole, setNewRole] = useState('')
  const [notifForm, setNotifForm] = useState({ title: '', message: '', type: 'info' })
  const [saving, setSaving] = useState(false)
  const [createForm, setCreateForm] = useState({ full_name: '', email: '', password: '', role: 'admin' })

  const load = () => {
    setLoading(true)
    adminApi.users().then((d: unknown) => { if (Array.isArray(d)) setUsers(d as AdminUser[]) }).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const filtered = users.filter(u => !search || (u.email + u.full_name).toLowerCase().includes(search.toLowerCase()))

  const handleToggle = async (u: AdminUser) => {
    if ((u.role === 'super_admin') && !isSuperAdmin) { toast.error('Cannot modify super admin'); return }
    setSaving(true)
    try {
      await adminApi.toggleUser(u.id, { is_active: !u.is_active })
      setUsers(p => p.map(x => x.id === u.id ? { ...x, is_active: !x.is_active } : x))
      toast.success(`User ${u.is_active ? 'deactivated' : 'activated'}`)
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Failed') }
    setSaving(false)
    setSelUser(null)
  }

  const handleRoleChange = async () => {
    if (!selUser || !newRole) return
    if (!isSuperAdmin) { toast.error('Only super admins can change roles'); return }
    setSaving(true)
    try {
      await adminApi.updateUserRole(selUser.id, newRole)
      setUsers(p => p.map(u => u.id === selUser.id ? { ...u, role: newRole } : u))
      toast.success(`Role updated to ${newRole}`)
      setSelUser(null)
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Failed to update role') }
    setSaving(false)
  }

  const handleCreateAdmin = async () => {
    if (!createForm.full_name || !createForm.email || !createForm.password) { toast.error('All fields required'); return }
    if (!isSuperAdmin) { toast.error('Only super admins can create admin accounts'); return }
    setSaving(true)
    try {
      await adminApi.createAdminUser(createForm)
      toast.success(`Admin account created for ${createForm.email}`)
      setShowCreate(false)
      setCreateForm({ full_name: '', email: '', password: '', role: 'admin' })
      load()
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Failed to create admin') }
    setSaving(false)
  }

  const handleSendNotif = async () => {
    if (!selUser || !notifForm.title || !notifForm.message) { toast.error('Title and message required'); return }
    setSaving(true)
    try {
      await notificationApi.adminSend({ ...notifForm, target: `user:${selUser.id}` })
      toast.success(`Notification sent to ${selUser.full_name}`)
      setShowNotif(false)
      setNotifForm({ title: '', message: '', type: 'info' })
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Failed to send notification') }
    setSaving(false)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">Manage users, roles and access privileges</p>
        </div>
        {isSuperAdmin && (
          <button className="btn-primary" onClick={() => setShowCreate(true)}>
            <Icon name="person_add" size="sm"/>Create Admin User
          </button>
        )}
      </div>

      {!isSuperAdmin && <Alert type="info">You can view and manage regular users. Role changes and admin creation require super admin privileges.</Alert>}

      <div className="card">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="relative max-w-sm flex-1">
            <Icon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
            <input className="input-field pl-9 w-full" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
          <span className="text-sm text-slate-500">{filtered.length} users</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="table-header">User</th>
                <th className="table-header">Role</th>
                <th className="table-header">Plan</th>
                <th className="table-header">Status</th>
                <th className="table-header">Joined</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan={6} className="table-cell text-center py-10 text-slate-400">Loading users...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="table-cell text-center py-10 text-slate-400">No users found</td></tr>
              ) : filtered.map(u => (
                <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="table-cell">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">{u.full_name?.charAt(0) || '?'}</div>
                      <div><p className="font-semibold text-sm">{u.full_name}</p><p className="text-xs text-slate-400">{u.email}</p></div>
                    </div>
                  </td>
                  <td className="table-cell"><span className={roleColor(u.role)}>{u.role?.replace(/_/g, ' ')}</span></td>
                  <td className="table-cell"><span className="badge-neutral capitalize">{u.plan || 'free'}</span></td>
                  <td className="table-cell"><span className={u.is_active ? 'badge-success' : 'badge-danger'}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td className="table-cell text-slate-500 text-xs">{formatDate(u.created_at)}</td>
                  <td className="table-cell">
                    <div className="flex gap-2">
                      <button className="btn-ghost text-xs py-1 px-2" onClick={() => { setSelUser(u); setNewRole(u.role) }}>
                        <Icon name="manage_accounts" size="sm"/>Manage
                      </button>
                      <button className="btn-ghost text-xs py-1 px-2 text-blue-500" onClick={() => { setSelUser(u); setShowNotif(true) }}>
                        <Icon name="notifications" size="sm"/>Notify
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage User Modal */}
      <Modal open={!!selUser && !showNotif} onClose={() => setSelUser(null)} title="Manage User"
        footer={
          <div className="flex gap-3 w-full">
            <button className="btn-secondary" onClick={() => setSelUser(null)}>Close</button>
            {isSuperAdmin && newRole !== selUser?.role && (
              <button className="btn-primary" onClick={handleRoleChange} disabled={saving}>Change Role</button>
            )}
            {selUser && (selUser.role !== 'super_admin' || isSuperAdmin) && (
              <button className={selUser?.is_active ? 'btn-danger ml-auto' : 'btn-success ml-auto'} onClick={() => selUser && handleToggle(selUser)} disabled={saving}>
                {selUser?.is_active ? 'Deactivate' : 'Activate'} User
              </button>
            )}
          </div>
        }>
        {selUser && (
          <div className="space-y-4">
            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4">
              <p className="font-bold text-slate-900 dark:text-white">{selUser.full_name}</p>
              <p className="text-sm text-slate-500">{selUser.email}</p>
              <div className="flex gap-2 mt-2">
                <span className={roleColor(selUser.role)}>{selUser.role?.replace(/_/g, ' ')}</span>
                <span className={selUser.is_active ? 'badge-success' : 'badge-danger'}>{selUser.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
            {isSuperAdmin && selUser.role !== 'super_admin' && (
              <div>
                <label className="label">Assign Role</label>
                <div className="space-y-2">
                  {ROLES.map(r => (
                    <label key={r.value} className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${newRole === r.value ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-700 hover:border-primary/40'}`}>
                      <input type="radio" name="role" value={r.value} checked={newRole === r.value} onChange={() => setNewRole(r.value)} className="mt-0.5 accent-primary"/>
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">{r.label}</p>
                        <p className="text-xs text-slate-500">{r.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {(selUser.role === 'super_admin') && !isSuperAdmin && (
              <Alert type="warning">Super admin accounts can only be modified by other super admins.</Alert>
            )}
          </div>
        )}
      </Modal>

      {/* Send Notification Modal */}
      <Modal open={showNotif} onClose={() => { setShowNotif(false); setSelUser(null) }} title={`Send Notification to ${selUser?.full_name || ''}`}
        footer={
          <><button className="btn-secondary" onClick={() => { setShowNotif(false); setSelUser(null) }}>Cancel</button>
          <button className="btn-primary" onClick={handleSendNotif} disabled={saving || !notifForm.title || !notifForm.message}>
            {saving ? 'Sending...' : 'Send Notification'}
          </button></>
        }>
        <div className="space-y-4">
          <div>
            <label className="label">Notification Type</label>
            <select className="input-field" value={notifForm.type} onChange={e => setNotifForm(f => ({ ...f, type: e.target.value }))}>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="success">Success</option>
              <option value="error">Urgent</option>
              <option value="tax">Tax Deadline</option>
            </select>
          </div>
          <div>
            <label className="label">Title *</label>
            <input className="input-field" placeholder="Notification title" value={notifForm.title} onChange={e => setNotifForm(f => ({ ...f, title: e.target.value }))}/>
          </div>
          <div>
            <label className="label">Message *</label>
            <textarea className="input-field resize-none" rows={4} placeholder="Your message..." value={notifForm.message} onChange={e => setNotifForm(f => ({ ...f, message: e.target.value }))}/>
          </div>
        </div>
      </Modal>

      {/* Create Admin Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Admin User"
        footer={
          <><button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
          <button className="btn-primary" onClick={handleCreateAdmin} disabled={saving}>
            {saving ? 'Creating...' : 'Create Admin Account'}
          </button></>
        }>
        <div className="space-y-4">
          <Alert type="warning">Admin accounts have access to the admin panel. Only create accounts for trusted team members.</Alert>
          <div>
            <label className="label">Full Name *</label>
            <input className="input-field" placeholder="Jane Doe" value={createForm.full_name} onChange={e => setCreateForm(f => ({ ...f, full_name: e.target.value }))}/>
          </div>
          <div>
            <label className="label">Email Address *</label>
            <input className="input-field" type="email" placeholder="jane@taxsmartgh.com" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}/>
          </div>
          <div>
            <label className="label">Temporary Password *</label>
            <input className="input-field" type="password" placeholder="Minimum 8 characters" value={createForm.password} onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}/>
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input-field" value={createForm.role} onChange={e => setCreateForm(f => ({ ...f, role: e.target.value }))}>
              {ROLES.filter(r => r.value === 'admin' || r.value === 'viewer').map(r => (
                <option key={r.value} value={r.value}>{r.label} — {r.desc}</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  )
}
export default AdminUsersPage
