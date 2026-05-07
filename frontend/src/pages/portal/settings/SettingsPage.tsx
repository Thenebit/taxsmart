import React, { useState, useEffect } from 'react'
import { Toggle, Icon } from '../../../components/ui'
import { useAppDispatch, useAppSelector } from '../../../store'
import { toggleDarkMode } from '../../../store/slices/uiSlice'
import { businessApi } from '../../../services/api'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

const INDUSTRIES = ['Manufacturing', 'Technology', 'Retail', 'Agriculture', 'Financial Services', 'Healthcare', 'Education', 'Construction', 'Transport', 'Hospitality', 'Other']
const FISCAL_YEARS = ['December 31', 'March 31', 'June 30', 'September 30']

const SettingsPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { darkMode } = useAppSelector(s => s.ui)
  const { user } = useAppSelector(s => s.auth)
  const [biz, setBiz] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', tin: '', vat_number: '', industry: '', address: '', phone: '', website: '', fiscal_year_end: 'December 31', vat_registered: false })
  const [notifs, setNotifs] = useState({ email: true, sms: false, vat: true, cit: true, paye: true, news: false })
  const [showCancel, setShowCancel] = useState(false)

  useEffect(() => {
    businessApi.get().then((d: any) => {
      setBiz(d)
      setForm({ name: d.name || '', tin: d.tin || '', vat_number: d.vat_number || '', industry: d.industry || '', address: d.address || '', phone: d.phone || '', website: d.website || '', fiscal_year_end: d.fiscal_year_end || 'December 31', vat_registered: d.vat_registered || false })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await businessApi.update(form)
      toast.success('Business information updated')
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to save changes')
    } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      <div><h1 className="page-title">Settings</h1><p className="page-subtitle">Manage your business profile, notifications and preferences</p></div>

      {/* Business Info */}
      <div className="card p-6 space-y-4">
        <h3 className="font-bold text-slate-900 dark:text-white">Business Information</h3>
        {loading ? <div className="h-40 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          : (
          <>
            <div className="grid grid-cols-2 gap-4">
              {[['Business Name', 'name', 'text', 'ACME Limited Ghana'], ['TIN Number', 'tin', 'text', 'C0012345678'], ['VAT Reg No.', 'vat_number', 'text', 'VAT0012345'], ['Phone', 'phone', 'tel', '+233 20 000 0000'], ['Website', 'website', 'url', 'https://yourbusiness.com']].map(([l, k, t, ph]) => (
                <div key={k}><label className="label">{l}</label><input className="input-field" type={t} placeholder={ph} value={(form as any)[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}/></div>
              ))}
              <div><label className="label">Industry</label>
                <select className="input-field" value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))}>
                  {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
                </select>
              </div>
              <div><label className="label">Fiscal Year End</label>
                <select className="input-field" value={form.fiscal_year_end} onChange={e => setForm(f => ({ ...f, fiscal_year_end: e.target.value }))}>
                  {FISCAL_YEARS.map(f => <option key={f}>{f}</option>)}
                </select>
              </div>
            </div>
            <div><label className="label">Registered Address</label>
              <textarea className="input-field h-16 resize-none" placeholder="15 Independence Avenue, Accra, Ghana" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}/>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="vat_reg" className="w-4 h-4 accent-primary" checked={form.vat_registered} onChange={e => setForm(f => ({ ...f, vat_registered: e.target.checked }))}/>
              <label htmlFor="vat_reg" className="text-sm font-semibold cursor-pointer">VAT Registered</label>
            </div>
            <div className="flex justify-end">
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><Icon name="autorenew" size="sm" className="animate-spin"/>Saving...</> : <><Icon name="save" size="sm"/>Save Changes</>}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Notification Preferences */}
      <div className="card p-6 space-y-4">
        <h3 className="font-bold text-slate-900 dark:text-white">Notification Preferences</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">These preferences are saved locally on this device.</p>
        {[{ k: 'email', l: 'Email Notifications', d: 'Receive alerts via email' }, { k: 'vat', l: 'VAT Filing Reminders', d: '14 days before VAT deadline' }, { k: 'cit', l: 'CIT Reminders', d: 'Installment and filing reminders' }, { k: 'paye', l: 'PAYE Reminders', d: 'Monthly payroll reminders' }, { k: 'news', l: 'Tax Law Updates', d: 'GRA notices and regulation changes' }].map(({ k, l, d }) => (
          <div key={k} className="flex items-center justify-between py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
            <div><p className="font-semibold text-sm text-slate-800 dark:text-slate-200">{l}</p><p className="text-xs text-slate-400 mt-0.5">{d}</p></div>
            <button onClick={() => setNotifs(p => ({ ...p, [k]: !p[k as keyof typeof p] }))}
              className={`relative w-11 h-6 rounded-full transition-colors ${notifs[k as keyof typeof notifs] ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'}`}>
              <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${notifs[k as keyof typeof notifs] ? 'translate-x-5.5' : 'translate-x-0.5'}`}/>
            </button>
          </div>
        ))}
      </div>

      {/* Appearance */}
      <div className="card p-6">
        <h3 className="font-bold text-slate-900 dark:text-white mb-4">Appearance</h3>
        <div className="flex items-center justify-between">
          <div><p className="font-semibold text-sm">Dark Mode</p><p className="text-xs text-slate-400">Switch between light and dark themes</p></div>
          <button onClick={() => dispatch(toggleDarkMode())} className={`relative w-11 h-6 rounded-full transition-colors ${darkMode ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'}`}>
            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${darkMode ? 'translate-x-5.5' : 'translate-x-0.5'}`}/>
          </button>
        </div>
      </div>

      {/* Subscription */}
      <div className="card p-6 space-y-4">
        <h3 className="font-bold text-slate-900 dark:text-white">Subscription</h3>
        <div className="flex items-center justify-between p-4 bg-primary/5 dark:bg-primary/10 rounded-xl border border-primary/20">
          <div>
            <p className="font-extrabold text-primary">{(user?.plan || 'Free').charAt(0).toUpperCase() + (user?.plan || 'free').slice(1)} Plan</p>
            <p className="text-xs text-slate-500 mt-0.5">{user?.plan === 'free' ? 'No active subscription' : 'Active subscription'}</p>
          </div>
          <div className="flex gap-2">
            {user?.plan && user.plan !== 'free' && <button className="btn-secondary text-xs py-2" onClick={() => setShowCancel(true)}>Cancel Plan</button>}
            <button className="btn-primary text-xs py-2" onClick={() => navigate('/subscription')}>
              {user?.plan === 'free' ? 'Upgrade Plan' : 'Manage Plan'}
            </button>
          </div>
        </div>
      </div>

      {showCancel && (
        <div className="modal-overlay" onClick={() => setShowCancel(false)}>
          <div className="modal-content max-w-sm mx-4" onClick={e => e.stopPropagation()}>
            <div className="p-6 text-center space-y-4">
              <Icon name="warning" className="text-red-500 block mx-auto" size="xl"/>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Cancel Subscription?</h2>
              <p className="text-sm text-slate-500">You'll lose access to paid features at end of billing period.</p>
              <div className="flex gap-3 justify-center">
                <button className="btn-secondary" onClick={() => setShowCancel(false)}>Keep Plan</button>
                <button className="btn-danger" onClick={() => { toast.error('Contact support to cancel your subscription'); setShowCancel(false) }}>Request Cancellation</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
export default SettingsPage
