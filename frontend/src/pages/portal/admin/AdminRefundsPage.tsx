import React, { useState, useEffect } from 'react'
import { Icon, Alert, Modal } from '../../../components/ui'
import { formatCurrency, formatDate } from '../../../utils/helpers'
import { adminApi } from '../../../services/api'
import { useAppSelector } from '../../../store'
import toast from 'react-hot-toast'

interface Refund { id: string; payment_id: string; amount: number; reason: string; status: string; created_at: string }

const statusStyle = (s: string) => ({ pending: 'badge-warning', super_admin_approval: 'badge-info', approved: 'badge-primary', rejected: 'badge-danger', processed: 'badge-success' }[s] || 'badge-neutral')

const AdminRefundsPage: React.FC = () => {
  const { user } = useAppSelector(s => s.auth)
  const isSuperAdmin = user?.role === 'super_admin'
  const [refunds, setRefunds] = useState<Refund[]>([])
  const [loading, setLoading] = useState(true)
  const [selRefund, setSelRefund] = useState<Refund | null>(null)
  const [notes, setNotes] = useState('')
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    adminApi.refunds.list().then((d: unknown) => { if (Array.isArray(d)) setRefunds(d) }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const handleApprove = async () => {
    if (!selRefund || !isSuperAdmin) return
    setProcessing(true)
    try {
      await adminApi.refunds.approve(selRefund.id, { notes })
      setRefunds(p => p.map(r => r.id === selRefund.id ? { ...r, status: 'processed' } : r))
      toast.success('Refund approved and processed via Paystack')
      setSelRefund(null); setNotes('')
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      toast.error(e.response?.data?.detail || 'Failed to process refund')
    } finally { setProcessing(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="page-title">Refund Requests</h1><p className="page-subtitle">Refunds require super admin approval and are processed automatically via Paystack</p></div>
      {!isSuperAdmin && <Alert type="warning">You can view refund requests, but only Super Admins can approve and process refunds. This ensures financial controls.</Alert>}
      {isSuperAdmin && <Alert type="info">As Super Admin, you can approve refunds. Approved refunds are automatically processed via Paystack API. All actions are audit logged.</Alert>}
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
              <th className="table-header">Request Date</th><th className="table-header">Payment ID</th>
              <th className="table-header">Amount</th><th className="table-header">Reason</th>
              <th className="table-header">Status</th><th className="table-header">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? <tr><td colSpan={6} className="table-cell text-center py-8 text-slate-400">Loading...</td></tr>
                : refunds.length === 0 ? <tr><td colSpan={6} className="table-cell text-center py-8 text-slate-400">No refund requests. Connect backend to see live data.</td></tr>
                  : refunds.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="table-cell text-slate-500">{formatDate(r.created_at)}</td>
                      <td className="table-cell font-mono text-xs">{r.payment_id?.slice(0, 8)}...</td>
                      <td className="table-cell font-bold text-primary">{formatCurrency(r.amount)}</td>
                      <td className="table-cell max-w-xs truncate">{r.reason}</td>
                      <td className="table-cell"><span className={statusStyle(r.status)}>{r.status}</span></td>
                      <td className="table-cell">
                        {r.status === 'pending' && isSuperAdmin && (
                          <button className="btn-primary text-xs py-1.5 px-3" onClick={() => setSelRefund(r)}>Review & Approve</button>
                        )}
                        {!isSuperAdmin && r.status === 'pending' && <span className="text-xs text-slate-400">Awaiting super admin</span>}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!selRefund} onClose={() => { setSelRefund(null); setNotes('') }} title="Approve Refund Request"
        footer={
          <><button className="btn-secondary" onClick={() => { setSelRefund(null); setNotes('') }}>Cancel</button>
            <button className="btn-danger" onClick={() => { toast.error('Refund rejected'); setSelRefund(null) }}>Reject</button>
            <button className="btn-primary" onClick={handleApprove} disabled={processing}>
              {processing ? 'Processing...' : 'Approve & Process via Paystack'}
            </button></>
        }>
        {selRefund && (
          <div className="space-y-4">
            <Alert type="warning">This will immediately process a refund of <strong>{formatCurrency(selRefund.amount)}</strong> via Paystack. This action cannot be undone.</Alert>
            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Refund Amount</span><span className="font-extrabold text-primary">{formatCurrency(selRefund.amount)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Reason</span><span className="font-semibold">{selRefund.reason}</span></div>
            </div>
            <div><label className="label">Super Admin Notes (required)</label>
              <textarea className="input-field h-20 resize-none" placeholder="Add approval notes for audit trail..." value={notes} onChange={e => setNotes(e.target.value)} /></div>
          </div>
        )}
      </Modal>
    </div>
  )
}
export default AdminRefundsPage
