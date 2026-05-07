import React, { useState, useEffect } from 'react'
import { Icon, Modal } from '../../../components/ui'
import { formatCurrency, formatDate } from '../../../utils/helpers'
import { taxApi } from '../../../services/api'
import { useTaxRates } from '../../../hooks/useTaxRates'
import toast from 'react-hot-toast'

const sc = (s: string) => ({ draft: 'badge-neutral', issued: 'badge-success', submitted: 'badge-info', archived: 'badge-warning', DRAFT: 'badge-neutral', FILED: 'badge-success' }[s] || 'badge-neutral')

const WHTPage: React.FC = () => {
  const [certs, setCerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const { rates } = useTaxRates()
  const whtRates = rates.filter(r => r.category === 'WHT').map(r => ({ t: r.name, r: r.rate }))
  const displayRates = whtRates.length > 0 ? whtRates : [{ t: 'Services', r: 5 }, { t: 'Goods Supply', r: 3 }, { t: 'Management Fees', r: 15 }, { t: 'Rent', r: 8 }, { t: 'Dividends', r: 8 }, { t: 'Interest', r: 8 }]
  const [form, setForm] = useState({ payee: '', tin: '', type: 'Services', gross: '', rate: '5' })

  const load = async () => {
    setLoading(true)
    try { const d = await taxApi.list() as any[]; setCerts(Array.isArray(d) ? d.filter((x: any) => x.tax_type === 'WHT' || x.tax_type === 'wht') : []) }
    catch { /* ignore */ } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const handleCreate = async () => {
    if (!form.payee || !form.gross) { toast.error('Payee name and gross amount are required'); return }
    setSaving(true)
    try {
      const gross = parseFloat(form.gross), rate = parseFloat(form.rate)
      const wht = gross * rate / 100
      const due = new Date(); due.setMonth(due.getMonth() + 1, 14)
      await taxApi.create({ tax_type: 'WHT', period: new Date().toLocaleDateString('en-GH', { month: 'long', year: 'numeric' }), due_date: due.toISOString().slice(0, 10), calculated_data: { payee: form.payee, tin: form.tin, type: form.type, gross, rate, wht, net: gross - wht } })
      toast.success(`WHT certificate for ${form.payee} created`)
      setShowNew(false); setForm({ payee: '', tin: '', type: 'Services', gross: '', rate: '5' }); load()
    } catch (err: any) { toast.error(err?.response?.data?.detail || 'Could not create certificate') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div><h1 className="page-title">Withholding Tax</h1><p className="page-subtitle">WHT certificates — rates loaded live from database</p></div>
        <button className="btn-primary" onClick={() => setShowNew(true)}><Icon name="add" size="sm" />New Certificate</button>
      </div>
      <div className="card p-5"><h3 className="font-bold mb-3">2026 WHT Rates</h3>
        <div className="flex flex-wrap gap-2">{displayRates.slice(0,6).map(r => <span key={r.t} className="badge-neutral">{r.t}: {r.r}%</span>)}</div>
      </div>
      {loading ? <div className="space-y-2">{[1,2,3].map(i=><div key={i} className="h-14 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse"/>)}</div>
        : certs.length === 0 ? (
        <div className="card p-16 text-center text-slate-400"><Icon name="description" size="xl" className="block mx-auto mb-3 opacity-40"/><p className="font-semibold text-lg mb-1">No WHT certificates yet</p><button className="btn-primary mx-auto mt-3" onClick={()=>setShowNew(true)}><Icon name="add" size="sm"/>Create First Certificate</button></div>
      ) : (
        <div className="card divide-y divide-slate-100 dark:divide-slate-800">
          {certs.map((c: any) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/30">
              <div><p className="font-bold">{c.calculated_data?.payee || c.period}</p><p className="text-sm text-slate-500">Type: {c.calculated_data?.type || '—'} · Rate: {c.calculated_data?.rate || '—'}%</p></div>
              <div className="flex items-center gap-4">
                {c.calculated_data?.wht && <p className="font-extrabold text-primary">WHT: {formatCurrency(c.calculated_data.wht)}</p>}
                <span className={sc(c.status)}>{c.status}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="New WHT Certificate"
        footer={<><button className="btn-secondary" onClick={() => setShowNew(false)}>Cancel</button><button className="btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create Certificate'}</button></>}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Payee Name *</label><input className="input-field" placeholder="ABC Consultants Ltd" value={form.payee} onChange={e=>setForm(f=>({...f,payee:e.target.value}))}/></div>
            <div><label className="label">Payee TIN</label><input className="input-field" placeholder="C0012345678" value={form.tin} onChange={e=>setForm(f=>({...f,tin:e.target.value}))}/></div>
            <div><label className="label">Payment Type</label><select className="input-field" value={form.type} onChange={e=>{const r=displayRates.find(x=>x.t===e.target.value);setForm(f=>({...f,type:e.target.value,rate:String(r?.r||5)}))}}>
              {displayRates.map(r=><option key={r.t}>{r.t}</option>)}
            </select></div>
            <div><label className="label">WHT Rate (%)</label><input className="input-field" type="number" value={form.rate} onChange={e=>setForm(f=>({...f,rate:e.target.value}))}/></div>
            <div><label className="label">Gross Amount (GHS) *</label><input className="input-field" type="number" placeholder="50000" value={form.gross} onChange={e=>setForm(f=>({...f,gross:e.target.value}))}/></div>
            <div><label className="label">WHT Deductible</label><input className="input-field bg-slate-50 dark:bg-slate-800" readOnly value={form.gross&&form.rate?formatCurrency(parseFloat(form.gross)*parseFloat(form.rate)/100):'0.00'}/></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
export default WHTPage
