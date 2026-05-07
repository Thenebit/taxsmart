import React, { useState, useEffect } from 'react'
import { Icon, Modal, Alert } from '../../../components/ui'
import { formatCurrency } from '../../../utils/helpers'
import { adminApi } from '../../../services/api'
import toast from 'react-hot-toast'

interface Plan { plan_key: string; name: string; price_monthly: number; price_annual: number; features: string[]; is_popular: boolean; is_active: boolean; max_transactions: number; max_employees: number; max_users: number; display_order: number }

const AdminPlansPage: React.FC = () => {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Plan | null>(null)
  const [form, setForm] = useState<Partial<Plan>>({})
  const [featureInput, setFeatureInput] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    adminApi.plans.list().then((d: unknown) => { if (Array.isArray(d)) setPlans(d) }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const openEdit = (p: Plan) => { setEditing(p); setForm(p); setFeatureInput(''); setShowModal(true) }
  const openNew = () => { setEditing(null); setForm({ plan_key: '', name: '', price_monthly: 0, price_annual: 0, features: [], is_popular: false, is_active: true, max_transactions: -1, max_employees: -1, max_users: 1, display_order: plans.length }); setFeatureInput(''); setShowModal(true) }

  const handleSave = async () => {
    setSaving(true)
    try {
      await adminApi.plans.save(form)
      toast.success(`Plan "${form.name}" saved`)
      adminApi.plans.list().then((d: unknown) => { if (Array.isArray(d)) setPlans(d) })
      setShowModal(false)
    } catch { toast.error('Failed to save plan') }
    finally { setSaving(false) }
  }

  const addFeature = () => {
    if (!featureInput.trim()) return
    setForm(f => ({ ...f, features: [...(f.features || []), featureInput.trim()] }))
    setFeatureInput('')
  }
  const removeFeature = (i: number) => setForm(f => ({ ...f, features: (f.features || []).filter((_, idx) => idx !== i) }))

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div><h1 className="page-title">Subscription Plans</h1><p className="page-subtitle">Manage pricing, features and Paystack integration -- no code required</p></div>
        <button className="btn-primary" onClick={openNew}><Icon name="add" size="sm" />Add Plan</button>
      </div>
      <Alert type="info">Changes to plans are reflected on the public pricing page immediately. Paystack plan codes link this to actual billing.</Alert>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {loading ? <p className="text-slate-400 col-span-4">Loading plans...</p>
          : plans.map(p => (
            <div key={p.plan_key} className={`card p-5 relative ${p.is_popular ? 'border-primary ring-2 ring-primary' : ''} ${!p.is_active ? 'opacity-60' : ''}`}>
              {p.is_popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-extrabold px-3 py-1 rounded-full">POPULAR</div>}
              <div className="flex items-center justify-between mb-3">
                <p className="font-extrabold">{p.name}</p>
                <span className={p.is_active ? 'badge-success' : 'badge-neutral'}>{p.is_active ? 'Active' : 'Hidden'}</span>
              </div>
              <p className="text-2xl font-black text-primary mb-1">{p.price_monthly === 0 && p.plan_key !== 'free' ? 'Custom' : p.price_monthly === 0 ? 'Free' : formatCurrency(p.price_monthly)}</p>
              <p className="text-xs text-slate-400 mb-4">/month · Annual: {p.price_annual > 0 ? formatCurrency(p.price_annual / 12) + '/mo' : '--'}</p>
              <ul className="space-y-1.5 mb-4">
                {(p.features || []).slice(0, 4).map((f, i) => <li key={i} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400"><Icon name="check" size="sm" className="text-green-500" />{f}</li>)}
                {(p.features || []).length > 4 && <li className="text-xs text-slate-400">+{(p.features || []).length - 4} more features</li>}
              </ul>
              <button className="btn-secondary w-full justify-center text-xs py-2" onClick={() => openEdit(p)}><Icon name="edit" size="sm" />Edit Plan</button>
            </div>
          ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? `Edit: ${editing.name}` : 'New Subscription Plan'} size="lg"
        footer={<><button className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save Plan'}</button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Plan Key (unique ID)</label><input className="input-field font-mono" placeholder="e.g. pro" value={form.plan_key || ''} onChange={e => setForm(f => ({ ...f, plan_key: e.target.value }))} /></div>
            <div><label className="label">Display Name</label><input className="input-field" placeholder="e.g. Pro Accountant" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="label">Monthly Price (GHS)</label><input type="number" className="input-field" value={form.price_monthly || 0} onChange={e => setForm(f => ({ ...f, price_monthly: parseFloat(e.target.value) }))} /></div>
            <div><label className="label">Annual Total Price (GHS)</label><input type="number" className="input-field" value={form.price_annual || 0} onChange={e => setForm(f => ({ ...f, price_annual: parseFloat(e.target.value) }))} /></div>
            <div><label className="label">Max Transactions (-1 = unlimited)</label><input type="number" className="input-field" value={form.max_transactions ?? -1} onChange={e => setForm(f => ({ ...f, max_transactions: parseInt(e.target.value) }))} /></div>
            <div><label className="label">Max Users</label><input type="number" className="input-field" value={form.max_users ?? 1} onChange={e => setForm(f => ({ ...f, max_users: parseInt(e.target.value) }))} /></div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-primary" checked={form.is_popular || false} onChange={e => setForm(f => ({ ...f, is_popular: e.target.checked }))} /><span className="text-sm font-semibold">Mark as Popular</span></label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-primary" checked={form.is_active !== false} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} /><span className="text-sm font-semibold">Active / Visible</span></label>
          </div>
          <div>
            <label className="label">Features</label>
            <div className="flex gap-2 mb-2">
              <input className="input-field flex-1" placeholder="Add a feature..." value={featureInput} onChange={e => setFeatureInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && addFeature()} />
              <button className="btn-primary px-4" onClick={addFeature}><Icon name="add" size="sm" /></button>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {(form.features || []).map((f, i) => (
                <div key={i} className="flex items-center justify-between bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-2">
                  <span className="text-sm">{f}</span>
                  <button onClick={() => removeFeature(i)} className="text-red-400 hover:text-red-600"><Icon name="close" size="sm" /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
export default AdminPlansPage
