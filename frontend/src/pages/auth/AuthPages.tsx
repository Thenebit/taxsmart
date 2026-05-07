import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../store'
import { loginUser, registerUser, clearError } from '../../store/slices/authSlice'
import { toggleDarkMode } from '../../store/slices/uiSlice'
import { authApi, paymentApi, cmsApi } from '../../services/api'
import toast from 'react-hot-toast'

const ADMIN_SLUG = import.meta.env.VITE_ADMIN_SLUG || 'txsmrt-gh-mgmt'

/* ── SVG Illustrations ──────────────────────────────────────────────────── */
const AuthIllustration: React.FC<{ variant?: 'login' | 'register' | 'success' }> = ({ variant = 'login' }) => {
  if (variant === 'success') return (
    <svg viewBox="0 0 300 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-xs mx-auto">
      <circle cx="150" cy="100" r="70" fill="#dcfce7" stroke="#86efac" strokeWidth="2">
        <animate attributeName="r" values="70;76;70" dur="2s" repeatCount="indefinite"/>
      </circle>
      <circle cx="150" cy="100" r="50" fill="#22c55e"/>
      <polyline points="130,100 145,115 172,88" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
  if (variant === 'register') return (
    <svg viewBox="0 0 320 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-xs mx-auto">
      <rect x="60" y="20" width="200" height="220" rx="16" fill="white" stroke="#e2e8f0" strokeWidth="2"/>
      <rect x="60" y="20" width="200" height="44" rx="16" fill="#135bec"/>
      <rect x="60" y="48" width="200" height="16" rx="0" fill="#135bec"/>
      <text x="160" y="47" textAnchor="middle" fontSize="13" fill="white" fontWeight="800">Create Account</text>
      {[0,1,2,3].map(i => (
        <g key={i}>
          <rect x="80" y={80+i*40} width="60" height="8" rx="4" fill="#94a3b8" opacity="0.6"/>
          <rect x="80" y={93+i*40} width="160" height="20" rx="6" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1"/>
          <rect x="86" y={98+i*40} width={[80,60,100,50][i]} height="10" rx="4" fill="#bfdbfe"/>
        </g>
      ))}
      <rect x="80" y="250" width="160" height="26" rx="10" fill="#135bec"/>
      <text x="160" y="267" textAnchor="middle" fontSize="11" fill="white" fontWeight="700">Create Account</text>
    </svg>
  )
  return (
    <svg viewBox="0 0 320 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-xs mx-auto">
      <rect x="50" y="60" width="220" height="140" rx="12" fill="#1e293b" stroke="#334155" strokeWidth="2"/>
      <rect x="60" y="70" width="200" height="120" rx="8" fill="#0f172a"/>
      <rect x="70" y="80" width="180" height="28" rx="6" fill="#1e293b"/>
      <rect x="76" y="86" width="50" height="8" rx="4" fill="#135bec"/>
      <rect x="70" y="116" width="80" height="64" rx="6" fill="#1e293b"/>
      <rect x="76" y="122" width="68" height="18" rx="4" fill="#135bec" opacity="0.8"/>
      <text x="110" y="135" textAnchor="middle" fontSize="8" fill="white" fontWeight="700">GHS 125,400</text>
      <rect x="160" y="116" width="90" height="64" rx="6" fill="#1e293b"/>
      {[20,40,30,55,45,60].map((h,i) => (
        <rect key={i} x={166+i*12} y={176-h} width="9" height={h} rx="3" fill={i===5?'#135bec':'#334155'}/>
      ))}
      <circle cx="240" cy="90" r="20" fill="#dcfce7" stroke="#86efac" strokeWidth="2">
        <animate attributeName="r" values="20;24;20" dur="3s" repeatCount="indefinite"/>
      </circle>
      <text x="240" y="95" textAnchor="middle" fontSize="13">🔐</text>
    </svg>
  )
}

/* ── Brand Panel ────────────────────────────────────────────────────────── */
interface BrandPanelProps {
  quote?: string
  author?: string
  illustrationVariant?: 'login' | 'register'
}

const BrandPanel: React.FC<BrandPanelProps> = ({ quote, author, illustrationVariant = 'login' }) => (
  <div className="hidden lg:flex lg:w-[50%] relative flex-col justify-between p-10 overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 min-h-screen">
    <div className="absolute inset-0 opacity-[0.05]"
      style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '28px 28px' }}/>
    <div className="absolute top-1/3 -left-20 w-72 h-72 rounded-full opacity-20 blur-3xl"
      style={{ background: 'radial-gradient(circle,#3b82f6,transparent)' }}/>
    <div className="relative z-10">
      <Link to="/" className="flex items-center gap-3 group">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
          <span className="material-symbols-outlined text-white text-lg">account_balance_wallet</span>
        </div>
        <div>
          <span className="font-black text-white text-lg tracking-tight block leading-none">TaxSmart</span>
          <span className="text-blue-400 text-[10px] font-bold tracking-[4px]">GHANA 2026</span>
        </div>
      </Link>
    </div>
    <div className="relative z-10 flex-1 flex flex-col justify-center py-6">
      <div className="inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-4 py-2 mb-6 w-fit">
        <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"/>
        <span className="text-white/80 text-xs font-bold tracking-wider">Ghana's #1 AI Tax Platform</span>
      </div>
      <h2 className="text-3xl font-black text-white leading-tight mb-3">
        File taxes smarter.
        <br/>
        <span style={{ background: 'linear-gradient(90deg,#60a5fa,#a78bfa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
          Grow faster.
        </span>
      </h2>
      <p className="text-blue-200 text-sm leading-relaxed mb-8 max-w-xs">
        AI-powered VAT, PAYE, CIT and WHT compliance for Ghanaian businesses.
      </p>
      <div className="mb-8">
        <AuthIllustration variant={illustrationVariant}/>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[['2,000+','Businesses'],['95%','Compliance'],['24/7','AI Support']].map(([v,l]) => (
          <div key={l} className="rounded-2xl p-3 text-center" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <p className="text-white font-black text-lg leading-none">{v}</p>
            <p className="text-blue-300 text-[10px] mt-1 font-semibold">{l}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mb-8">
        {['VAT','PAYE','CIT','WHT','SSNIT','GRA Filing'].map(t => (
          <span key={t} className="flex items-center gap-1.5 text-xs text-white/70 font-semibold px-3 py-1.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full"/>{t}
          </span>
        ))}
      </div>
      {quote && (
        <div className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <p className="text-white/90 text-sm italic leading-relaxed mb-3">{quote}</p>
          {author && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-black">
                {author.charAt(0)}
              </div>
              <p className="text-blue-300 text-xs font-semibold">{author}</p>
            </div>
          )}
        </div>
      )}
    </div>
    <div className="relative z-10 flex items-center gap-2">
      <span className="material-symbols-outlined text-green-400 text-sm filled">verified_user</span>
      <p className="text-blue-300 text-xs">256-bit encrypted. GRA compliant. Always secure.</p>
    </div>
  </div>
)

/* ── Password Strength ──────────────────────────────────────────────────── */
const PasswordStrength: React.FC<{ password: string }> = ({ password }) => {
  const checks = [
    { label: '8+ chars', ok: password.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Lowercase', ok: /[a-z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
    { label: 'Special', ok: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
  ]
  const score = checks.filter(c => c.ok).length
  const color = score <= 2 ? '#ef4444' : score <= 3 ? '#f59e0b' : score === 4 ? '#3b82f6' : '#22c55e'
  const label = score <= 2 ? 'Weak' : score <= 3 ? 'Fair' : score === 4 ? 'Good' : 'Strong'
  if (!password) return null
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1.5 items-center">
        {[1,2,3,4,5].map(i => (
          <div key={i} className="h-1.5 flex-1 rounded-full transition-all" style={{ background: i <= score ? color : '#e2e8f0' }}/>
        ))}
        <span className="text-xs font-bold ml-1" style={{ color }}>{label}</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {checks.map(c => (
          <span key={c.label} className="text-xs flex items-center gap-1" style={{ color: c.ok ? '#16a34a' : '#94a3b8' }}>
            <span className="material-symbols-outlined text-xs filled">{c.ok ? 'check_circle' : 'radio_button_unchecked'}</span>
            {c.label}
          </span>
        ))}
      </div>
    </div>
  )
}

/* ── Error Box ──────────────────────────────────────────────────────────── */
const ErrorBox: React.FC<{ error: string | null }> = ({ error }) => {
  if (!error) return null
  return (
    <div className="rounded-xl p-4 flex gap-3 mb-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30">
      <span className="material-symbols-outlined text-red-500 flex-shrink-0 mt-0.5 text-lg filled">error</span>
      <p className="text-sm text-red-700 dark:text-red-400 font-semibold">{error}</p>
    </div>
  )
}

/* ── Input Field ────────────────────────────────────────────────────────── */
const inputCls = "w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-3 pl-11 pr-4 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
const labelCls = "block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2"

/* ── Dark Mode Toggle ───────────────────────────────────────────────────── */
const DarkToggle: React.FC = () => {
  const dispatch = useAppDispatch()
  const { darkMode } = useAppSelector(s => s.ui)
  return (
    <button onClick={() => dispatch(toggleDarkMode())} title="Toggle dark mode"
      className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
      <span className="material-symbols-outlined text-lg">{darkMode ? 'light_mode' : 'dark_mode'}</span>
    </button>
  )
}

/* ── Payment Modal ──────────────────────────────────────────────────────── */
interface PlanInfo { name: string; plan_key: string; price_monthly: number; price_annual: number }

const PaymentModal: React.FC<{ plan: PlanInfo; onClose: () => void; email: string }> = ({ plan, onClose, email }) => {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly')
  const [loading, setLoading] = useState(false)
  const price = billing === 'annual' ? Math.round(plan.price_annual / 12) : plan.price_monthly
  const total = billing === 'annual' ? plan.price_annual : plan.price_monthly

  const handlePay = async () => {
    setLoading(true)
    try {
      const res = await paymentApi.initializeGuest({ plan_key: plan.plan_key, billing, email, callback_url: `${window.location.origin}/payment/verify` }) as { authorization_url: string }
      window.location.href = res.authorization_url
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      toast.error(e.response?.data?.detail || 'Payment setup failed. Try again.')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="bg-gradient-to-br from-primary to-violet-600 p-6 text-center">
          <span className="material-symbols-outlined text-white text-4xl mb-2 block">payment</span>
          <h3 className="text-xl font-black text-white">Activate {plan.name}</h3>
          <p className="text-blue-100 text-sm mt-1">Secure payment via Paystack</p>
        </div>
        <div className="p-6">
          <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 mb-5">
            <button onClick={() => setBilling('monthly')}
              className={`flex-1 py-2.5 text-sm font-bold transition-colors ${billing === 'monthly' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-400'}`}>
              Monthly
            </button>
            <button onClick={() => setBilling('annual')}
              className={`flex-1 py-2.5 text-sm font-bold transition-colors ${billing === 'annual' ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-400'}`}>
              Annual (-20%)
            </button>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl p-4 mb-5">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-600 dark:text-slate-400">{plan.name} ({billing})</span>
              <span className="font-black text-slate-900 dark:text-white">GH&#8373; {price}/mo</span>
            </div>
            <div className="border-t border-slate-200 dark:border-slate-700 mt-3 pt-3 flex justify-between">
              <span className="font-bold text-slate-900 dark:text-white">Total today</span>
              <span className="font-black text-primary text-lg">GH&#8373; {total}</span>
            </div>
          </div>
          <button onClick={handlePay} disabled={loading}
            className="w-full bg-primary hover:bg-blue-700 text-white font-black py-3.5 rounded-xl text-sm disabled:opacity-60 flex items-center justify-center gap-2">
            {loading
              ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span>Redirecting...</>
              : <><span className="material-symbols-outlined text-sm">payment</span>Pay GH&#8373; {total} &amp; Activate</>
            }
          </button>
          <button onClick={onClose} className="w-full mt-3 py-2.5 text-sm font-semibold text-slate-400 hover:text-slate-600 transition-colors">
            Cancel — start with Free plan
          </button>
        </div>
      </div>
    </div>
  )
}

/* ══ LOGIN PAGE ═════════════════════════════════════════════════════════════ */
export const LoginPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { isLoading, error } = useAppSelector(s => s.auth)
  const { darkMode } = useAppSelector(s => s.ui)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [brandQuote, setBrandQuote] = useState({ quote: '', author: '' })

  useEffect(() => { dispatch(clearError()) }, [dispatch])
  useEffect(() => {
    cmsApi.getTestimonials().then((t: unknown) => {
      const arr = t as { content: string; name: string; role?: string }[]
      if (Array.isArray(arr) && arr.length > 0) {
        const idx = Math.floor(Math.random() * arr.length)
        setBrandQuote({ quote: `"${arr[idx].content}"`, author: `${arr[idx].name}${arr[idx].role ? ', ' + arr[idx].role : ''}` })
      }
    }).catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    dispatch(clearError())
    const res = await dispatch(loginUser({ email, password }))
    if (loginUser.fulfilled.match(res)) {
      const u = res.payload as { role: string }
      toast.success('Welcome back!')
      if ((u.role || '').toUpperCase().includes('ADMIN')) navigate(`/${ADMIN_SLUG}`)
      else navigate(searchParams.get('next') || '/dashboard')
    }
  }

  return (
    <div className={`min-h-screen flex ${darkMode ? 'dark' : ''} bg-white dark:bg-slate-950`} style={{ fontFamily: "'Manrope','Inter',sans-serif" }}>
      <BrandPanel illustrationVariant="login" quote={brandQuote.quote || undefined} author={brandQuote.author || undefined}/>
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 overflow-y-auto relative bg-white dark:bg-slate-950">
        <DarkToggle/>
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-lg">account_balance_wallet</span>
            </div>
            <span className="font-black text-slate-900 dark:text-white text-lg">TaxSmart<span className="text-primary"> GH</span></span>
          </Link>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-1">Welcome back</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-7 text-sm">Sign in to your TaxSmart GH account</p>
          <ErrorBox error={error}/>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelCls}>Email Address</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">email</span>
                <input type="email" required autoComplete="email" className={inputCls}
                  placeholder="kwame@business.com" value={email} onChange={e => setEmail(e.target.value)}/>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={labelCls} style={{ marginBottom: 0 }}>Password</label>
                <Link to="/forgot-password" className="text-xs text-primary font-semibold hover:underline">Forgot?</Link>
              </div>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">lock</span>
                <input type={showPw ? 'text' : 'password'} required autoComplete="current-password"
                  className={inputCls + ' pr-11'} placeholder="Your password"
                  value={password} onChange={e => setPassword(e.target.value)}/>
                <button type="button" onClick={() => setShowPw(p => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <span className="material-symbols-outlined text-lg">{showPw ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-lg shadow-primary/20 disabled:opacity-60 transition-all">
              {isLoading
                ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span>Signing in...</>
                : <><span className="material-symbols-outlined text-sm">login</span>Sign In</>
              }
            </button>
          </form>
          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"/>
            <span className="text-xs text-slate-400 font-semibold">OR</span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700"/>
          </div>
          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            No account?{' '}
            <Link to="/register" className="text-primary font-bold hover:underline">Create one free</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

/* ══ REGISTER PAGE ══════════════════════════════════════════════════════════ */
export const RegisterPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isLoading, error } = useAppSelector(s => s.auth)
  const { darkMode } = useAppSelector(s => s.ui)
  const [step, setStep] = useState(1)
  const [showPw, setShowPw] = useState(false)
  const [plans, setPlans] = useState<any[]>([])
  const [brandQuote, setBrandQuote] = useState({ quote: '', author: '' })
  const [paymentModal, setPaymentModal] = useState<PlanInfo | null>(null)
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', confirm: '',
    business_name: '', business_type: 'sole_proprietor', tin: '', phone: '', agreed: false,
  })

  useEffect(() => { dispatch(clearError()) }, [dispatch])
  useEffect(() => {
    cmsApi.getPlans().then((p: unknown) => {
      if (Array.isArray(p)) setPlans(p)
    }).catch(() => {})
    cmsApi.getTestimonials().then((t: unknown) => {
      const arr = t as { content: string; name: string; role?: string }[]
      if (Array.isArray(arr) && arr.length > 0) {
        setBrandQuote({ quote: `"${arr[0].content}"`, author: `${arr[0].name}${arr[0].role ? ', ' + arr[0].role : ''}` })
      }
    }).catch(() => {})
  }, [])

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }))

  const validateStep1 = (): string | null => {
    if (!form.full_name.trim()) return 'Full name is required'
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Valid email is required'
    if (form.password.length < 8) return 'Password must be at least 8 characters'
    if (!/[A-Z]/.test(form.password)) return 'Password needs an uppercase letter'
    if (!/[a-z]/.test(form.password)) return 'Password needs a lowercase letter'
    if (!/\d/.test(form.password)) return 'Password needs a number'
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(form.password)) return 'Password needs a special character'
    if (form.password !== form.confirm) return 'Passwords do not match'
    return null
  }

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault()
    const err = validateStep1()
    if (err) { toast.error(err, { duration: 5000 }); return }
    setStep(2)
  }

  const handleStep2 = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.business_name.trim()) { toast.error('Business name is required'); return }
    if (!form.agreed) { toast.error('Please agree to the Terms of Service'); return }
    setStep(3)
  }

  const handleSelectPlan = async (planKey: string) => {
    if (planKey === 'enterprise') { toast('Contact sales@taxsmartgh.com for enterprise pricing'); return }
    dispatch(clearError())
    const { confirm: _c, agreed: _a, ...payload } = form
    const res = await dispatch(registerUser(payload))
    if (!registerUser.fulfilled.match(res)) return
    if (planKey === 'free') {
      toast.success('Account created! Welcome to TaxSmart GH.')
      navigate('/dashboard')
      return
    }
    const selected = plans.find((p: any) => p.plan_key === planKey)
    if (selected) {
      setPaymentModal(selected as PlanInfo)
    } else {
      toast.success('Account created!')
      navigate('/dashboard')
    }
  }

  return (
    <div className={`min-h-screen flex ${darkMode ? 'dark' : ''} bg-white dark:bg-slate-950`} style={{ fontFamily: "'Manrope','Inter',sans-serif" }}>
      <BrandPanel
        illustrationVariant="register"
        quote={brandQuote.quote || undefined}
        author={brandQuote.author || undefined}
      />
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 overflow-y-auto relative bg-white dark:bg-slate-950">
        <DarkToggle/>
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2.5 mb-7 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-lg">account_balance_wallet</span>
            </div>
            <span className="font-black text-slate-900 dark:text-white text-lg">TaxSmart<span className="text-primary"> GH</span></span>
          </Link>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            {[1,2,3].map(n => (
              <React.Fragment key={n}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-black transition-all ${step > n ? 'bg-green-500 text-white' : step === n ? 'bg-primary text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                  {step > n ? <span className="material-symbols-outlined text-sm">check</span> : n}
                </div>
                {n < 3 && <div className={`flex-1 h-1.5 rounded-full transition-all ${step > n ? 'bg-green-500' : 'bg-slate-100 dark:bg-slate-800'}`}/>}
              </React.Fragment>
            ))}
            <span className="text-xs text-slate-400 ml-1">{['Account','Business','Plan'][step-1]}</span>
          </div>

          <ErrorBox error={error}/>

          {/* STEP 1 */}
          {step === 1 && (
            <form onSubmit={handleStep1} className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">Create your account</h1>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Join thousands of Ghanaian businesses</p>
              </div>
              <div>
                <label className={labelCls}>Full Name *</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">person</span>
                  <input type="text" required autoComplete="name" className={inputCls} placeholder="Kwame Mensah"
                    value={form.full_name} onChange={e => set('full_name', e.target.value)}/>
                </div>
              </div>
              <div>
                <label className={labelCls}>Email Address *</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">email</span>
                  <input type="email" required autoComplete="email" className={inputCls} placeholder="kwame@business.com"
                    value={form.email} onChange={e => set('email', e.target.value)}/>
                </div>
              </div>
              <div>
                <label className={labelCls}>Phone Number</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">phone</span>
                  <input type="tel" autoComplete="tel" className={inputCls} placeholder="+233 20 000 0000"
                    value={form.phone} onChange={e => set('phone', e.target.value)}/>
                </div>
              </div>
              <div>
                <label className={labelCls}>Password *</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">lock</span>
                  <input type={showPw ? 'text' : 'password'} className={inputCls + ' pr-11'} placeholder="Create a strong password"
                    value={form.password} onChange={e => set('password', e.target.value)}/>
                  <button type="button" onClick={() => setShowPw(p => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <span className="material-symbols-outlined text-lg">{showPw ? 'visibility_off' : 'visibility'}</span>
                  </button>
                </div>
                <PasswordStrength password={form.password}/>
              </div>
              <div>
                <label className={labelCls}>Confirm Password *</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">lock</span>
                  <input type="password" className={inputCls} placeholder="Repeat your password"
                    value={form.confirm} onChange={e => set('confirm', e.target.value)}/>
                </div>
                {form.confirm && form.password !== form.confirm && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">error</span>Passwords do not match
                  </p>
                )}
              </div>
              <button type="submit"
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-lg shadow-primary/20 transition-all">
                Continue <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </form>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <form onSubmit={handleStep2} className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">Your business</h1>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Tell us about your business</p>
              </div>
              <div>
                <label className={labelCls}>Business Name *</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">business</span>
                  <input type="text" required className={inputCls} placeholder="ACME Limited Ghana"
                    value={form.business_name} onChange={e => set('business_name', e.target.value)}/>
                </div>
              </div>
              <div>
                <label className={labelCls}>Business Type *</label>
                <select className={inputCls.replace('pl-11','pl-4')} value={form.business_type} onChange={e => set('business_type', e.target.value)}>
                  <option value="sole_proprietor">Sole Proprietor / Freelancer</option>
                  <option value="partnership">Partnership</option>
                  <option value="limited_company">Limited Liability Company</option>
                  <option value="ngo">NGO / Non-Profit</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>TIN Number (optional)</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">badge</span>
                  <input type="text" className={inputCls} placeholder="C0012345678"
                    value={form.tin} onChange={e => set('tin', e.target.value)}/>
                </div>
              </div>
              <div
                className={`flex items-start gap-3 p-4 rounded-xl cursor-pointer transition-all border ${form.agreed ? 'bg-primary/5 border-primary/30' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}
                onClick={() => set('agreed', !form.agreed)}>
                <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5 border-2 transition-all ${form.agreed ? 'bg-primary border-primary' : 'border-slate-300 dark:border-slate-600'}`}>
                  {form.agreed && <span className="material-symbols-outlined text-white text-xs">check</span>}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 select-none leading-relaxed">
                  I agree to the{' '}
                  <Link to="/policies/terms" target="_blank" className="text-primary font-semibold hover:underline" onClick={e => e.stopPropagation()}>Terms of Service</Link>
                  {' '}and{' '}
                  <Link to="/policies/privacy" target="_blank" className="text-primary font-semibold hover:underline" onClick={e => e.stopPropagation()}>Privacy Policy</Link>
                </p>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setStep(1); dispatch(clearError()) }}
                  className="flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:border-primary/40 transition-all">
                  <span className="material-symbols-outlined text-sm">arrow_back</span>Back
                </button>
                <button type="submit" disabled={!form.agreed}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-lg disabled:opacity-50 transition-all">
                  Continue <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </button>
              </div>
            </form>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">Choose your plan</h1>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Start free or pay now to unlock full features</p>
              </div>
              {plans.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3"/>
                  <p className="font-semibold">Loading plans...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {plans.map((p: any) => {
                    const isEnterprise = p.price_monthly === 0 && p.plan_key !== 'free'
                    return (
                      <div key={p.plan_key}
                        className={`rounded-2xl p-4 border-2 cursor-pointer transition-all hover:border-primary/50 hover:shadow-md ${p.is_popular ? 'border-primary bg-primary/5 dark:bg-primary/10' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'}`}>
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${p.is_popular ? 'bg-primary' : 'bg-slate-100 dark:bg-slate-800'}`}>
                            <span className={`material-symbols-outlined text-lg ${p.is_popular ? 'text-white' : 'text-slate-600 dark:text-slate-400'}`}>
                              {p.plan_key === 'free' ? 'person' : p.plan_key === 'freelancer' ? 'work' : p.plan_key === 'pro' ? 'business_center' : 'corporate_fare'}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-slate-900 dark:text-white">{p.name}</span>
                              {p.is_popular && <span className="bg-primary text-white text-[10px] font-black px-2 py-0.5 rounded-full">POPULAR</span>}
                            </div>
                            <div className="flex flex-wrap gap-1 my-2">
                              {(p.features || []).slice(0, 3).map((f: string) => (
                                <span key={f} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full">{f}</span>
                              ))}
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-xl font-black text-slate-900 dark:text-white">
                                {isEnterprise ? 'Custom' : p.price_monthly === 0 ? 'Free' : `GH\u20B5 ${p.price_monthly}/mo`}
                              </span>
                              <button onClick={() => handleSelectPlan(p.plan_key)} disabled={isLoading}
                                className={`px-4 py-2 rounded-xl text-sm font-bold transition-all disabled:opacity-50 ${p.is_popular ? 'bg-primary text-white hover:bg-blue-700' : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-primary hover:text-primary'}`}>
                                {isLoading ? '...' : p.plan_key === 'free' ? 'Start Free' : isEnterprise ? 'Contact Sales' : 'Select & Pay'}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              <button type="button" onClick={() => { setStep(2); dispatch(clearError()) }}
                className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 transition-colors">
                <span className="material-symbols-outlined text-sm">arrow_back</span>Back
              </button>
            </div>
          )}

          <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-bold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>

      {paymentModal && (
        <PaymentModal
          plan={paymentModal}
          email={form.email}
          onClose={() => { setPaymentModal(null); navigate('/dashboard') }}
        />
      )}
    </div>
  )
}

/* ══ FORGOT PASSWORD ════════════════════════════════════════════════════════ */
export const ForgotPasswordPage: React.FC = () => {
  const { darkMode } = useAppSelector(s => s.ui)
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email) { setError('Please enter your email address'); return }
    setLoading(true)
    try {
      await authApi.forgotPassword(email)
      setSent(true)
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      setError(e.response?.data?.detail || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`min-h-screen flex ${darkMode ? 'dark' : ''} bg-white dark:bg-slate-950`} style={{ fontFamily: "'Manrope','Inter',sans-serif" }}>
      <BrandPanel illustrationVariant="login"/>
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative bg-white dark:bg-slate-950">
        <DarkToggle/>
        <div className="w-full max-w-md">
          {!sent ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                <span className="material-symbols-outlined text-primary text-3xl">lock_reset</span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Reset password</h1>
              <p className="text-slate-500 dark:text-slate-400 mb-7 text-sm">Enter your email and we will send a reset link.</p>
              <ErrorBox error={error}/>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className={labelCls}>Email Address</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">email</span>
                    <input type="email" required className={inputCls} placeholder="you@business.com"
                      value={email} onChange={e => setEmail(e.target.value)}/>
                  </div>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-lg disabled:opacity-60 transition-all">
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center">
              <AuthIllustration variant="success"/>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 mt-4">Check your inbox!</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-1 text-sm">We sent a reset link to:</p>
              <p className="font-bold text-primary mb-5">{email}</p>
              <p className="text-xs text-slate-400 mb-6">The link expires in 2 hours. Check your spam folder.</p>
              <button onClick={() => { setSent(false); setEmail('') }}
                className="text-primary font-semibold text-sm hover:underline">Use a different email</button>
            </div>
          )}
          <p className="text-center mt-6">
            <Link to="/login" className="text-sm text-primary font-semibold hover:underline flex items-center justify-center gap-1">
              <span className="material-symbols-outlined text-sm">arrow_back</span>Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

/* ══ RESET PASSWORD ═════════════════════════════════════════════════════════ */
export const ResetPasswordPage: React.FC = () => {
  const { token } = useParams<{ token: string }>()
  const { darkMode } = useAppSelector(s => s.ui)
  const navigate = useNavigate()
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (pw !== confirm) { setError('Passwords do not match'); return }
    setLoading(true)
    try {
      await authApi.resetPassword(token!, pw)
      toast.success('Password reset!')
      navigate('/login')
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } }
      setError(e.response?.data?.detail || 'Reset failed. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`min-h-screen flex ${darkMode ? 'dark' : ''} bg-white dark:bg-slate-950`} style={{ fontFamily: "'Manrope','Inter',sans-serif" }}>
      <BrandPanel illustrationVariant="login"/>
      <div className="flex-1 flex items-center justify-center px-6 py-12 relative bg-white dark:bg-slate-950">
        <DarkToggle/>
        <div className="w-full max-w-md">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
            <span className="material-symbols-outlined text-primary text-3xl">key</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Set new password</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-7 text-sm">Choose a strong password for your account.</p>
          <ErrorBox error={error}/>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelCls}>New Password</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">lock</span>
                <input type="password" required className={inputCls} placeholder="New password"
                  value={pw} onChange={e => setPw(e.target.value)}/>
              </div>
              <PasswordStrength password={pw}/>
            </div>
            <div>
              <label className={labelCls}>Confirm Password</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">lock</span>
                <input type="password" required className={inputCls} placeholder="Repeat new password"
                  value={confirm} onChange={e => setConfirm(e.target.value)}/>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3.5 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl text-sm shadow-lg disabled:opacity-60 transition-all">
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ══ VERIFY EMAIL ═══════════════════════════════════════════════════════════ */
export const VerifyEmailPage: React.FC = () => {
  const { token } = useParams<{ token: string }>()
  const { darkMode } = useAppSelector(s => s.ui)
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    authApi.verifyEmail(token!).then(() => setStatus('success')).catch((err: unknown) => {
      const e = err as { response?: { data?: { detail?: string } } }
      setMessage(e.response?.data?.detail || 'Invalid or expired verification link.')
      setStatus('error')
    })
  }, [token])

  return (
    <div className={`min-h-screen flex items-center justify-center px-4 ${darkMode ? 'dark' : ''} bg-white dark:bg-slate-950`} style={{ fontFamily: "'Manrope','Inter',sans-serif" }}>
      <div className="text-center max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl shadow-lg p-10 border border-slate-200 dark:border-slate-800">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-white">account_balance_wallet</span>
          </div>
          <span className="font-black text-slate-900 dark:text-white text-xl">TaxSmart<span className="text-primary"> GH</span></span>
        </Link>
        {status === 'loading' && (
          <><div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-6"/>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Verifying your email...</h2></>
        )}
        {status === 'success' && (
          <><AuthIllustration variant="success"/>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2 mt-4">Email Verified!</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">Your email is confirmed. You can now sign in.</p>
          <Link to="/login" className="inline-flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-bold text-sm transition-colors shadow-lg shadow-primary/20">
            <span className="material-symbols-outlined text-sm">login</span>Sign In Now
          </Link></>
        )}
        {status === 'error' && (
          <><div className="w-20 h-20 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-red-500 text-4xl filled">error</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Verification Failed</h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">{message || 'This link is invalid or has expired.'}</p>
          <Link to="/login" className="text-primary font-semibold hover:underline text-sm">Return to login</Link></>
        )}
      </div>
    </div>
  )
}
