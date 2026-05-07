import React, { useState } from 'react'
import { Icon, Alert, Modal } from '../../../components/ui'
import { useTaxRates, TaxRate } from '../../../hooks/useTaxRates'
import { api } from '../../../services/api'
import toast from 'react-hot-toast'
import { formatDate } from '../../../utils/helpers'

const CATEGORIES = ['VAT', 'NHIL', 'GetFL', 'CIT', 'PAYE', 'WHT', 'SSNIT']
const categoryColor: Record<string, string> = {
  VAT:'badge-primary', NHIL:'badge-info', GetFL:'badge-info',
  CIT:'badge-warning', PAYE:'badge-success', WHT:'badge-danger', SSNIT:'badge-neutral',
}

const AdminTaxRatesPage: React.FC = () => {
  const { rates, loading, byCategory, invalidateCache } = useTaxRates()
  const [selCat, setSelCat] = useState('ALL')
  const [editRate, setEditRate] = useState<TaxRate | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [editVal, setEditVal] = useState(0)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [newForm, setNewForm] = useState({ key:'', name:'', category:'VAT', rate:'', unit:'percent', description:'' })

  const displayed = selCat === 'ALL' ? rates : rates.filter(r => r.category === selCat)

  const openEdit = (r: TaxRate) => {
    setEditRate(r); setEditVal(r.rate); setEditName(r.name); setEditDesc(r.description || '')
  }

  const handleUpdate = async () => {
    if (!editRate) return
    setSaving(true)
    try {
      await api.put(`/tax-rates/${editRate.key}`, { rate: editVal, name: editName, description: editDesc })
      invalidateCache()
      toast.success(`"${editName}" updated to ${editVal}%`)
      setEditRate(null)
    } catch { toast.error('Failed to update rate') }
    finally { setSaving(false) }
  }

  const handleCreate = async () => {
    if (!newForm.key || !newForm.name || !newForm.rate) { toast.error('Fill all required fields'); return }
    setSaving(true)
    try {
      await api.post('/tax-rates/', { ...newForm, rate: parseFloat(newForm.rate) })
      invalidateCache()
      toast.success(`New rate "${newForm.name}" created`)
      setShowNew(false)
      setNewForm({ key:'', name:'', category:'VAT', rate:'', unit:'percent', description:'' })
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      toast.error(e.response?.data?.detail || 'Failed to create')
    } finally { setSaving(false) }
  }

  const handleDeactivate = async (r: TaxRate) => {
    if (!confirm(`Deactivate "${r.name}"?`)) return
    try {
      await api.delete(`/tax-rates/${r.key}`)
      invalidateCache()
      toast.success(`"${r.name}" deactivated`)
    } catch { toast.error('Failed') }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="page-title">Tax Rates Manager</h1>
          <p className="page-subtitle">Manage all Ghana tax rates dynamically. Changes apply immediately across the platform including VAT calculations, PAYE payslips, WHT certificates and the AI assistant. No code changes required.</p>
        </div>
        <button className="btn-primary" onClick={() => setShowNew(true)}><Icon name="add" size="sm"/>Add New Rate</button>
      </div>

      <Alert type="warning">Changing tax rates updates all calculations immediately. Ensure new rates are officially published by GRA before updating. All changes are permanently logged in the audit trail.</Alert>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(byCategory).slice(0,4).map(([cat, catRates]) => (
          <div key={cat} className="card p-4 cursor-pointer hover:border-primary/40 transition-colors" onClick={() => setSelCat(cat)}>
            <div className="flex items-center justify-between mb-2">
              <span className={categoryColor[cat]||'badge-neutral'}>{cat}</span>
              <span className="text-xs text-slate-400">{catRates.length} rates</span>
            </div>
            <p className="text-2xl font-extrabold text-primary">{catRates[0]?.rate}%</p>
            <p className="text-xs text-slate-400 mt-0.5 truncate">{catRates[0]?.name}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        <button onClick={() => setSelCat('ALL')} className={`tab-btn ${selCat==='ALL'?'active':''}`}>All Rates</button>
        {CATEGORIES.map(c => <button key={c} onClick={() => setSelCat(c)} className={`tab-btn ${selCat===c?'active':''}`}>{c}</button>)}
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
              <th className="table-header">Rate Name</th>
              <th className="table-header">Key</th>
              <th className="table-header">Category</th>
              <th className="table-header text-right">Rate</th>
              <th className="table-header">Description</th>
              <th className="table-header">Updated</th>
              <th className="table-header">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? <tr><td colSpan={7} className="table-cell text-center py-8 text-slate-400">Loading rates...</td></tr>
                : displayed.map(r => (
                <tr key={r.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="table-cell font-semibold">{r.name}</td>
                  <td className="table-cell font-mono text-xs text-slate-500">{r.key}</td>
                  <td className="table-cell"><span className={categoryColor[r.category]||'badge-neutral'}>{r.category}</span></td>
                  <td className="table-cell text-right font-extrabold text-primary text-lg">{r.rate}%</td>
                  <td className="table-cell text-slate-500 text-xs max-w-xs truncate">{r.description}</td>
                  <td className="table-cell text-xs text-slate-400">{r.updated_at ? formatDate(r.updated_at) : 'Default'}</td>
                  <td className="table-cell">
                    <div className="flex gap-1">
                      <button className="btn-primary text-xs py-1 px-3" onClick={() => openEdit(r)}>Edit</button>
                      <button className="btn-ghost text-xs py-1 px-2 text-red-500 hover:text-red-600" onClick={() => handleDeactivate(r)}><Icon name="delete" size="sm"/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!editRate} onClose={() => setEditRate(null)} title={`Edit: ${editRate?.name}`}
        footer={<><button className="btn-secondary" onClick={() => setEditRate(null)}>Cancel</button><button className="btn-primary" onClick={handleUpdate} disabled={saving}>{saving?'Saving...':'Save Changes'}</button></>}>
        {editRate && (
          <div className="space-y-4">
            <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-4">
              <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Current rate: <strong>{editRate.rate}%</strong></p>
              <p className="text-xs text-amber-600 mt-1">This change takes effect immediately across all calculations.</p>
            </div>
            <div><label className="label">Rate Name</label><input className="input-field" value={editName} onChange={e => setEditName(e.target.value)}/></div>
            <div>
              <label className="label">New Rate (%)</label>
              <div className="relative">
                <input type="number" step="0.1" min="0" max="100" className="input-field pr-12 text-2xl font-extrabold" value={editVal} onChange={e => setEditVal(parseFloat(e.target.value)||0)}/>
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-2xl font-extrabold text-slate-400">%</span>
              </div>
            </div>
            <div><label className="label">Description</label><input className="input-field" value={editDesc} onChange={e => setEditDesc(e.target.value)}/></div>
            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-xs text-slate-500 space-y-1">
              <p>Key: <code className="font-mono">{editRate.key}</code> | Category: {editRate.category}</p>
              <p className="text-amber-600">Change is permanently logged in the audit trail.</p>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={showNew} onClose={() => setShowNew(false)} title="Add New Tax Rate"
        footer={<><button className="btn-secondary" onClick={() => setShowNew(false)}>Cancel</button><button className="btn-primary" onClick={handleCreate} disabled={saving}>{saving?'Creating...':'Create Rate'}</button></>}>
        <div className="space-y-4">
          <Alert type="info">Add new levies introduced by GRA with no code changes. The new rate applies immediately platform-wide.</Alert>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Unique Key * (no spaces)</label><input className="input-field font-mono" placeholder="e.g. new_levy_2025" value={newForm.key} onChange={e => setNewForm(f => ({...f, key:e.target.value.toLowerCase().replace(/\s/g,'_')}))} /></div>
            <div><label className="label">Rate Name *</label><input className="input-field" placeholder="e.g. New GRA Levy 2025" value={newForm.name} onChange={e => setNewForm(f => ({...f, name:e.target.value}))} /></div>
            <div><label className="label">Category *</label>
              <select className="input-field" value={newForm.category} onChange={e => setNewForm(f => ({...f, category:e.target.value}))}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                <option value="Other">Other</option>
              </select>
            </div>
            <div><label className="label">Rate (%) *</label><input type="number" step="0.1" min="0" max="100" className="input-field" placeholder="0.0" value={newForm.rate} onChange={e => setNewForm(f => ({...f, rate:e.target.value}))} /></div>
          </div>
          <div><label className="label">Description</label><input className="input-field" placeholder="Brief description of this tax rate..." value={newForm.description} onChange={e => setNewForm(f => ({...f, description:e.target.value}))}/></div>
        </div>
      </Modal>
    </div>
  )
}
export default AdminTaxRatesPage
