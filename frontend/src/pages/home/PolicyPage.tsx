import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { cmsApi } from '../../services/api'
import { useAppSelector } from '../../store'
import { getCMSValue } from '../../store/slices/cmsSlice'

const PolicyPage: React.FC = () => {
  const { type } = useParams<{ type: string }>()
  const [policy, setPolicy] = useState<{ title: string; content: string; version: string; updated_at: string | null } | null>(null)
  const [loading, setLoading] = useState(true)
  const { assets, content } = useAppSelector(s => s.cms)
  const logoUrl = (assets as Record<string, { url: string }>)['logo']?.url
  const c = (key: string, fb = '') => getCMSValue(content, key, fb)
  const year = new Date().getFullYear()

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const data = await cmsApi.getPolicy(type || 'terms') as { title: string; content: string; version: string; updated_at: string | null }
        setPolicy(data)
      } catch {
        setPolicy({ title: 'Policy Not Found', content: '<p>This policy is not available yet.</p>', version: '1.0', updated_at: null })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [type])

  const policyTabs = [
    { key: 'terms', label: 'Terms of Service' },
    { key: 'privacy', label: 'Privacy Policy' },
    { key: 'cookie', label: 'Cookie Policy' },
  ]

  return (
    <div className="min-h-screen bg-white font-display">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            {logoUrl
              ? <img src={logoUrl} alt="TaxSmart GH" className="h-8" />
              : <><div className="bg-primary rounded-lg p-1.5"><span className="material-symbols-outlined text-white text-base">account_balance_wallet</span></div>
                 <span className="font-extrabold text-primary text-base tracking-tight">TaxSmart GH</span></>
            }
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-bold text-slate-700 hover:text-primary px-3 py-2">Log in</Link>
            <Link to="/register" className="bg-primary text-white text-sm font-bold px-5 py-2.5 rounded-lg hover:bg-blue-700">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="bg-slate-50 border-b border-slate-100 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <h1 className="text-3xl font-black text-slate-900 mb-4">{policy?.title || 'Policy'}</h1>
          {policy?.updated_at && (
            <p className="text-sm text-slate-400">Last updated: {new Date(policy.updated_at).toLocaleDateString('en-GH', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          )}
          {policy?.version && <p className="text-xs text-slate-400 mt-1">Version {policy.version}</p>}
        </div>
      </div>

      {/* Policy tabs */}
      <div className="border-b border-slate-200 bg-white sticky top-16 z-40">
        <div className="max-w-4xl mx-auto px-6 flex gap-1">
          {policyTabs.map(tab => (
            <Link
              key={tab.key}
              to={`/policies/${tab.key}`}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${type === tab.key ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-900'}`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <span className="material-symbols-outlined text-3xl text-slate-300 animate-spin">autorenew</span>
          </div>
        ) : (
          <article
            className="prose prose-slate max-w-none prose-headings:font-extrabold prose-h1:text-2xl prose-h2:text-xl prose-p:text-slate-600 prose-p:leading-relaxed"
            dangerouslySetInnerHTML={{ __html: policy?.content || '' }}
          />
        )}
      </div>

      {/* Footer */}
      <footer className="bg-primary text-white py-8 mt-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-blue-100 text-xs">© {year} {c('footer_copyright', 'TaxSmart GH Ltd. All rights reserved.')}</p>
          <div className="flex gap-4 text-xs">
            <Link to="/policies/terms" className="text-blue-100 hover:text-white">Terms</Link>
            <Link to="/policies/privacy" className="text-blue-100 hover:text-white">Privacy</Link>
            <Link to="/contact" className="text-blue-100 hover:text-white">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default PolicyPage
