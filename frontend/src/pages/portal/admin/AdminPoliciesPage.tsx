import React, { useState, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { cmsApi } from '../../../services/api'
import toast from 'react-hot-toast'

const POLICY_TYPES = [
  { key: 'terms', label: 'Terms of Service', icon: 'gavel', color: 'text-blue-600' },
  { key: 'privacy', label: 'Privacy Policy', icon: 'policy', color: 'text-violet-600' },
  { key: 'cookie', label: 'Cookie Policy', icon: 'cookie', color: 'text-amber-600' },
]

const DEFAULT_POLICIES: Record<string, { title: string; content: string }> = {
  terms: {
    title: 'Terms of Service',
    content: `<h2>1. Acceptance of Terms</h2>
<p>By accessing and using TaxSmart GH ("the Platform"), you accept and agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Platform.</p>

<h2>2. Description of Service</h2>
<p>TaxSmart GH is an AI-powered tax compliance platform designed to assist Ghanaian businesses and individuals with VAT, PAYE, CIT, WHT and SSNIT compliance. The Platform provides tools for tax calculation, filing assistance, and financial record keeping.</p>

<h2>3. User Accounts</h2>
<p>You must register for an account to use the Platform. You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account. You must notify us immediately of any unauthorised use of your account.</p>

<h2>4. Acceptable Use</h2>
<p>You agree to use the Platform only for lawful purposes and in accordance with Ghana's laws and regulations. You must not use the Platform to submit false or misleading tax information to the Ghana Revenue Authority (GRA).</p>

<h2>5. Tax Information Disclaimer</h2>
<p>The Platform provides tax calculation tools and filing assistance. While we strive for accuracy, TaxSmart GH does not replace the advice of a qualified tax professional. Users are responsible for the accuracy of their tax filings and compliance with GRA requirements.</p>

<h2>6. Subscription and Payment</h2>
<p>Paid plans are billed monthly or annually as selected. Payments are processed securely via Paystack. All prices are in Ghana Cedis (GHS). Subscriptions renew automatically unless cancelled.</p>

<h2>7. Data Privacy</h2>
<p>Your financial and personal data is encrypted and stored securely. We do not share your data with third parties except as required by law or as described in our Privacy Policy.</p>

<h2>8. Limitation of Liability</h2>
<p>TaxSmart GH shall not be liable for any penalties, interest, or other charges assessed by the GRA resulting from errors in user-provided data or late filings by the user.</p>

<h2>9. Termination</h2>
<p>We reserve the right to terminate or suspend accounts that violate these Terms of Service. Upon termination, your data will be retained for 90 days before deletion.</p>

<h2>10. Governing Law</h2>
<p>These Terms are governed by the laws of the Republic of Ghana. Any disputes shall be resolved in the courts of Ghana.</p>

<h2>11. Contact</h2>
<p>For questions about these Terms, contact us at legal@taxsmartgh.com.</p>`,
  },
  privacy: {
    title: 'Privacy Policy',
    content: `<h2>1. Information We Collect</h2>
<p>We collect information you provide directly, including name, email address, business details, TIN number, financial transactions, and tax filing data. We also collect usage data and device information automatically.</p>

<h2>2. How We Use Your Information</h2>
<p>We use your information to provide tax compliance services, calculate tax liabilities, generate GRA-compliant reports, send deadline reminders, and improve our Platform.</p>

<h2>3. Data Security</h2>
<p>All data is encrypted using AES-256 encryption at rest and TLS 1.3 in transit. We implement regular security audits and penetration testing. Your financial data is never sold to third parties.</p>

<h2>4. Data Sharing</h2>
<p>We do not sell your personal data. We may share data with: payment processors (Paystack) for subscription billing; cloud infrastructure providers (under strict data processing agreements); and law enforcement when legally required.</p>

<h2>5. Data Retention</h2>
<p>We retain your tax records for 7 years as required by Ghana tax law. You may request deletion of your account data, subject to legal retention requirements.</p>

<h2>6. Your Rights</h2>
<p>You have the right to access, correct, or delete your personal data. Contact privacy@taxsmartgh.com to exercise these rights.</p>

<h2>7. Cookies</h2>
<p>We use essential cookies for authentication and session management. See our Cookie Policy for details.</p>

<h2>8. Contact</h2>
<p>For privacy concerns: privacy@taxsmartgh.com | TaxSmart GH Ltd, 15 Independence Avenue, Accra, Ghana.</p>`,
  },
  cookie: {
    title: 'Cookie Policy',
    content: `<h2>1. What Are Cookies</h2>
<p>Cookies are small text files stored on your device when you visit our Platform. They help us provide a better experience and enable certain features.</p>

<h2>2. Cookies We Use</h2>
<p><strong>Essential Cookies:</strong> Required for authentication, session management and security. Cannot be disabled.</p>
<p><strong>Preference Cookies:</strong> Remember your settings such as dark mode preference and language.</p>
<p><strong>Analytics Cookies:</strong> Help us understand how the Platform is used so we can improve it (anonymised data only).</p>

<h2>3. Managing Cookies</h2>
<p>You can control cookies through your browser settings. Disabling essential cookies will prevent you from logging in to the Platform.</p>

<h2>4. Contact</h2>
<p>For cookie-related questions: support@taxsmartgh.com</p>`,
  },
}

const AdminPoliciesPage: React.FC = () => {
  const [sel, setSel] = useState('terms')
  const [content, setContent] = useState('')
  const [title, setTitle] = useState('')
  const [version, setVersion] = useState('1.0')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [preview, setPreview] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)

  const loadPolicy = async (type: string) => {
    setLoading(true)
    try {
      const p = await cmsApi.getPolicy(type) as { title?: string; content?: string; version?: string; updated_at?: string }
      if (p && p.content) {
        setTitle(p.title || DEFAULT_POLICIES[type].title)
        setContent(p.content)
        setVersion(p.version || '1.0')
        setUpdatedAt(p.updated_at || null)
      } else {
        // Use default content so admin can see and edit it
        setTitle(DEFAULT_POLICIES[type].title)
        setContent(DEFAULT_POLICIES[type].content)
        setVersion('1.0')
        setUpdatedAt(null)
      }
    } catch {
      setTitle(DEFAULT_POLICIES[type]?.title || '')
      setContent(DEFAULT_POLICIES[type]?.content || '')
    }
    setLoading(false)
  }

  useEffect(() => { loadPolicy(sel) }, [sel])

  const handleSave = async () => {
    setSaving(true)
    try {
      await cmsApi.updatePolicy(sel, { title, content, version })
      toast.success(`${POLICY_TYPES.find(p => p.key === sel)?.label} saved successfully`)
      setUpdatedAt(new Date().toISOString())
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to save policy')
    }
    setSaving(false)
  }

  const selPolicy = POLICY_TYPES.find(p => p.key === sel)

  // Simple formatting helpers
  const insertTag = (tag: string, wrap = false) => {
    const textarea = document.getElementById('policy-editor') as HTMLTextAreaElement
    if (!textarea) return
    const start = textarea.selectionStart, end = textarea.selectionEnd
    const selected = content.substring(start, end)
    let replacement = ''
    if (wrap) replacement = `<${tag}>${selected}</${tag}>`
    else replacement = `
<${tag}>${selected || 'Text here'}</${tag}>
`
    setContent(content.substring(0, start) + replacement + content.substring(end))
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="page-title">Policies &amp; Legal</h1>
          <p className="page-subtitle">Edit Terms of Service, Privacy Policy and Cookie Policy</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setPreview(p => !p)} className="btn-secondary">
            <Icon name={preview ? 'edit' : 'visibility'} size="sm"/>{preview ? 'Edit' : 'Preview'}
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? <><Icon name="autorenew" size="sm" className="animate-spin"/>Saving...</> : <><Icon name="save" size="sm"/>Save Policy</>}
          </button>
        </div>
      </div>

      {/* Policy tabs */}
      <div className="flex gap-3 flex-wrap">
        {POLICY_TYPES.map(p => (
          <button key={p.key} onClick={() => setSel(p.key)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all border-2 ${sel === p.key ? 'border-primary bg-primary/5 text-primary' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40'}`}>
            <span className={`material-symbols-outlined text-sm ${p.color}`}>{p.icon}</span>
            {p.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 bg-slate-100 dark:bg-slate-800 rounded-2xl animate-pulse"/>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Editor / Preview */}
          <div className="lg:col-span-2 card p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Policy Title</label>
                <input className="input-field" value={title} onChange={e => setTitle(e.target.value)} placeholder="Policy title"/>
              </div>
              <div>
                <label className="label">Version</label>
                <input className="input-field" value={version} onChange={e => setVersion(e.target.value)} placeholder="e.g. 1.0"/>
              </div>
            </div>

            {!preview ? (
              <>
                {/* Formatting toolbar */}
                <div className="flex flex-wrap gap-1.5 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  {[
                    { label: 'H2', action: () => insertTag('h2') },
                    { label: 'H3', action: () => insertTag('h3') },
                    { label: '<p>', action: () => insertTag('p') },
                    { label: 'Bold', action: () => insertTag('strong', true) },
                    { label: 'List', action: () => setContent(c => c + '\n<ul>\n  <li>Item 1</li>\n  <li>Item 2</li>\n</ul>\n') },
                    { label: 'Link', action: () => setContent(c => c + '<a href="https://gra.gov.gh">GRA Website</a>') },
                  ].map(btn => (
                    <button key={btn.label} type="button" onClick={btn.action}
                      className="px-2.5 py-1.5 text-xs font-bold bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600 hover:border-primary hover:text-primary transition-colors">
                      {btn.label}
                    </button>
                  ))}
                  <span className="text-xs text-slate-400 self-center ml-2">HTML formatting supported</span>
                </div>
                <textarea
                  id="policy-editor"
                  className="input-field font-mono text-sm leading-relaxed resize-none"
                  style={{ height: '400px' }}
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  placeholder="Enter policy content in HTML format..."
                />
              </>
            ) : (
              <div
                className="prose dark:prose-invert max-w-none p-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-y-auto"
                style={{ height: '460px', lineHeight: 1.8 }}
                dangerouslySetInnerHTML={{ __html: content }}
              />
            )}
          </div>

          {/* Sidebar info */}
          <div className="space-y-4">
            <div className="card p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center`}>
                  <span className={`material-symbols-outlined ${selPolicy?.color}`}>{selPolicy?.icon}</span>
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{selPolicy?.label}</p>
                  <p className="text-xs text-slate-400">Version {version}</p>
                </div>
              </div>
              {updatedAt && <p className="text-xs text-slate-400">Last updated: {new Date(updatedAt).toLocaleDateString('en-GH', { day: '2-digit', month: 'long', year: 'numeric' })}</p>}
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-500 mb-2">Public URL</p>
                <code className="text-xs bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-lg block break-all text-primary">/policies/{sel}</code>
              </div>
            </div>

            <div className="card p-5">
              <p className="font-bold text-slate-900 dark:text-white text-sm mb-3">Formatting Guide</p>
              <div className="space-y-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
                <p><span className="text-primary">&lt;h2&gt;</span>Section heading<span className="text-primary">&lt;/h2&gt;</span></p>
                <p><span className="text-primary">&lt;p&gt;</span>Paragraph<span className="text-primary">&lt;/p&gt;</span></p>
                <p><span className="text-primary">&lt;strong&gt;</span>Bold<span className="text-primary">&lt;/strong&gt;</span></p>
                <p><span className="text-primary">&lt;ul&gt;&lt;li&gt;</span>List item<span className="text-primary">&lt;/li&gt;&lt;/ul&gt;</span></p>
                <p><span className="text-primary">&lt;a href="..."&gt;</span>Link<span className="text-primary">&lt;/a&gt;</span></p>
              </div>
            </div>

            <div className="card p-5 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-1">
                <Icon name="info" size="sm"/>Legal Note
              </p>
              <p className="text-xs text-amber-600 dark:text-amber-300">
                Have a qualified Ghanaian legal professional review these policies before publishing. The defaults provided are templates only.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
export default AdminPoliciesPage
