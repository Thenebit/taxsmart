import React, { useEffect, useState, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../store'
import { loadCMSContent, getCMSValue } from '../../store/slices/cmsSlice'
import { toggleDarkMode } from '../../store/slices/uiSlice'

const ADMIN_SLUG = import.meta.env.VITE_ADMIN_SLUG || 'txsmrt-gh-mgmt'

const PageLoader: React.FC = () => (
  <div className="fixed inset-0 z-[9999] bg-white dark:bg-slate-950 flex flex-col items-center justify-center gap-4">
    <div className="flex items-center gap-3 mb-2">
      <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-xl">
        <span className="material-symbols-outlined text-white text-2xl">account_balance_wallet</span>
      </div>
      <div>
        <span className="font-black text-slate-900 dark:text-white text-2xl tracking-tight">TaxSmart</span>
        <span className="text-primary font-black text-2xl"> GH</span>
      </div>
    </div>
    <div className="w-48 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
      <div className="h-full bg-primary rounded-full" style={{ animation: 'loading 1.5s ease-in-out infinite', width: '60%' }} />
    </div>
    <p className="text-xs text-slate-400 font-semibold">Loading...</p>
    <style>{"@keyframes loading { 0%{transform:translateX(-100%)} 100%{transform:translateX(250%)} }"}</style>
  </div>
)

const LandingPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const { content, plans, testimonials, assets, isLoading, loaded } = useAppSelector(s => s.cms)
  const { isAuthenticated, user } = useAppSelector(s => s.auth)
  const { darkMode } = useAppSelector(s => s.ui)
  const [billingAnnual, setBillingAnnual] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [pageReady, setPageReady] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => { dispatch(loadCMSContent()) }, [dispatch])
  useEffect(() => {
    if (loaded) setTimeout(() => setPageReady(true), 200)
  }, [loaded])
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  const c = (key: string) => getCMSValue(content, key, '')
  const logo = (assets as Record<string, { url: string }>)['logo']?.url
  const heroBg = (assets as Record<string, { url: string }>)['hero_image']?.url

  // CMS stats — only show if value exists in backend
  const stats = [
    { icon: 'business', key: 'stat_businesses', label_key: 'stat_businesses_label' },
    { icon: 'verified_user', key: 'stat_compliance', label_key: 'stat_compliance_label' },
    { icon: 'savings', key: 'stat_savings', label_key: 'stat_savings_label' },
    { icon: 'support_agent', key: 'stat_support', label_key: 'stat_support_label' },
  ].filter(s => Boolean(c(s.key))) // Only render if value exists in CMS

  // Testimonials — only from backend, never hardcoded
  const reviews = testimonials as { id: string; name: string; role: string; content: string; rating: number }[]

  // Plans — only from backend
  const displayPlans = plans as { plan_key: string; name: string; price_monthly: number; price_annual: number; is_popular: boolean; features: string[]; is_active: boolean }[]
  const activePlans = displayPlans.filter(p => p.is_active !== false)

  const startTimer = useCallback(() => {
    if (timer.current) clearInterval(timer.current)
    if (reviews.length > 1) timer.current = setInterval(() => setActiveIdx(p => (p + 1) % reviews.length), 5500)
  }, [reviews.length])
  useEffect(() => { startTimer(); return () => { if (timer.current) clearInterval(timer.current) } }, [startTimer])
  const goTo = (i: number) => { setActiveIdx(i); startTimer() }

  const dashboardUrl = isAuthenticated
    ? ((user?.role || '').toUpperCase().includes('ADMIN') ? `/${ADMIN_SLUG}` : '/dashboard')
    : '/register'

  if (isLoading && !loaded) return <PageLoader />

  const year = new Date().getFullYear()

  return (
    <div className={`min-h-screen overflow-x-hidden ${darkMode ? 'dark' : ''}`} style={{ fontFamily: "'Manrope','Inter',sans-serif" }}>
      <style>{`
        .lp-bg { background:#fff; color:#0f172a; }
        .dark .lp-bg { background:#0f172a; color:#f1f5f9; }
        .lp-section { background:#f8fafc; }
        .dark .lp-section { background:#020617; }
        .lp-card { background:white; border:1px solid #e2e8f0; }
        .dark .lp-card { background:#1e293b; border-color:#334155; }
        .lp-nav { background:rgba(255,255,255,0.95); }
        .dark .lp-nav { background:rgba(15,23,42,0.95); }
        .lp-text { color:#0f172a; }
        .dark .lp-text { color:#f1f5f9; }
        .lp-sub { color:#64748b; }
        .dark .lp-sub { color:#94a3b8; }
        .lp-plan-popular { background:linear-gradient(135deg,#135bec,#4f46e5); }
        .lp-hover { transition:transform 0.3s,box-shadow 0.3s; }
        .lp-hover:hover { transform:translateY(-4px); }
        @keyframes lp-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        .lp-float { animation:lp-float 4s ease-in-out infinite; }
        @keyframes lp-ticker { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
        .lp-ticker { display:flex; animation:lp-ticker 35s linear infinite; }
        .lp-fade { animation:fadeIn 0.6s ease-out forwards; }
        @keyframes fadeIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* NAVBAR */}
      <nav className={`fixed top-0 inset-x-0 z-50 lp-nav backdrop-blur-sm border-b transition-all duration-300 ${scrolled ? 'shadow-sm border-slate-200 dark:border-slate-800' : 'border-transparent'}`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5">
            {logo
              ? <img src={logo} alt="TaxSmart GH" className="h-9" />
              : <><div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/30">
                    <span className="material-symbols-outlined text-white text-lg">account_balance_wallet</span>
                  </div>
                  <span className="font-black lp-text text-lg tracking-tight">TaxSmart<span className="text-primary"> GH</span></span></>
            }
          </Link>
          <div className="hidden md:flex items-center gap-8">
            {['#features','#pricing','#testimonials'].map(href => (
              activePlans.length > 0 || href !== '#pricing' ? (
                <a key={href} href={href} className="text-sm font-semibold lp-sub hover:text-primary transition-colors">
                  {href === '#features' ? 'Features' : href === '#pricing' ? 'Pricing' : 'Reviews'}
                </a>
              ) : null
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => dispatch(toggleDarkMode())} title="Toggle dark mode"
              className="w-9 h-9 flex items-center justify-center rounded-xl lp-sub hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <span className="material-symbols-outlined text-lg">{darkMode ? 'light_mode' : 'dark_mode'}</span>
            </button>
            <Link to="/login" className="hidden md:block text-sm font-semibold lp-sub hover:text-primary px-4 py-2 transition-colors">Log In</Link>
            <Link to={dashboardUrl} className="bg-primary hover:bg-blue-700 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-primary/20">
              {isAuthenticated ? 'Dashboard' : 'Start Free'}
            </Link>
            <button className="md:hidden lp-sub p-1" onClick={() => setMobileOpen(p => !p)}>
              <span className="material-symbols-outlined">{mobileOpen ? 'close' : 'menu'}</span>
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className="md:hidden lp-card border-t px-6 py-4 space-y-3">
            <a href="#features" className="block text-sm font-semibold lp-sub py-1.5" onClick={() => setMobileOpen(false)}>Features</a>
            {activePlans.length > 0 && <a href="#pricing" className="block text-sm font-semibold lp-sub py-1.5" onClick={() => setMobileOpen(false)}>Pricing</a>}
            {reviews.length > 0 && <a href="#testimonials" className="block text-sm font-semibold lp-sub py-1.5" onClick={() => setMobileOpen(false)}>Reviews</a>}
            <a href="/login" className="block text-sm font-semibold lp-sub py-1.5">Log In</a>
            <Link to="/register" className="block bg-primary text-center text-sm font-bold px-5 py-3 rounded-xl text-white">Get Started Free</Link>
          </div>
        )}
      </nav>

      {/* HERO */}
      <section className="lp-bg relative pt-24 pb-16 min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 50% at 60% 50%, rgba(19,91,236,0.07) 0%, transparent 70%)' }} />
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center w-full">
          <div className="lp-fade">
            {/* Badge — only show if CMS has a badge value */}
            {c('hero_badge') && (
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-2 text-xs font-bold mb-6">
                <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />{c('hero_badge')}
              </div>
            )}
            <h1 className="text-5xl lg:text-6xl font-black lp-text leading-[1.08] mb-5">
              {c('hero_title') || <>File Ghana<br /><span className="text-primary">Taxes Smarter.</span></>}
            </h1>
            {c('hero_subtitle') && (
              <p className="text-lg lp-sub leading-relaxed mb-8 max-w-md">{c('hero_subtitle')}</p>
            )}
            <div className="flex flex-wrap gap-3 mb-8">
              <Link to="/register" className="flex items-center gap-2 bg-primary hover:bg-blue-700 text-white px-7 py-3.5 rounded-xl font-bold text-sm shadow-xl shadow-primary/25 transition-all hover:-translate-y-0.5">
                <span className="material-symbols-outlined text-sm">rocket_launch</span>
                {c('hero_cta_primary') || 'Start for Free'}
              </Link>
              <a href="#features" className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-sm lp-card lp-sub hover:border-primary/40 transition-all">
                <span className="material-symbols-outlined text-sm">play_circle</span>
                {c('hero_cta_secondary') || 'See How It Works'}
              </a>
            </div>
            <div className="flex flex-wrap gap-5">
              {['verified_user|GRA Compliant|text-green-600','lock|256-bit Encrypted|text-blue-600','support_agent|24/7 AI Support|text-violet-600'].map(s => {
                const [icon, text, col] = s.split('|')
                return <div key={text} className="flex items-center gap-2 text-xs font-semibold lp-sub">
                  <span className={`material-symbols-outlined text-sm ${col}`}>{icon}</span>{text}
                </div>
              })}
            </div>
          </div>
          <div className="lp-float relative">
            {heroBg
              ? <img src={heroBg} alt="TaxSmart GH" className="w-full rounded-3xl shadow-2xl object-cover" />
              : (
                <div className="relative">
                  <div className="absolute -inset-4 rounded-[40px] bg-primary/5 dark:bg-primary/10 -z-10" />
                  {/* Animated dashboard illustration */}
                  <svg viewBox="0 0 560 420" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
                    <rect x="40" y="40" width="480" height="340" rx="20" fill="white" stroke="#e2e8f0" strokeWidth="1.5"/>
                    <rect x="40" y="40" width="480" height="50" rx="20" fill="#f8fafc"/>
                    <rect x="40" y="70" width="480" height="20" fill="#f8fafc"/>
                    <circle cx="68" cy="65" r="6" fill="#ef4444" opacity="0.7"/>
                    <circle cx="86" cy="65" r="6" fill="#f59e0b" opacity="0.7"/>
                    <circle cx="104" cy="65" r="6" fill="#22c55e" opacity="0.7"/>
                    <rect x="130" y="56" width="240" height="18" rx="9" fill="#e2e8f0"/>
                    <text x="250" y="68" textAnchor="middle" fontSize="8" fill="#94a3b8">taxsmartgh.com/dashboard</text>
                    <rect x="60" y="106" width="100" height="258" rx="10" fill="#f1f5f9"/>
                    {[0,1,2,3,4].map(i => <g key={i}><rect x="68" y={120+i*44} width="84" height="28" rx="6" fill={i===0?"#135bec":"transparent"}/><rect x="76" y={128+i*44} width="12" height="12" rx="3" fill={i===0?"white":"#94a3b8"}/><rect x="94" y={131+i*44} width="44" height="6" rx="3" fill={i===0?"white":"#cbd5e1"}/></g>)}
                    {[['Revenue','125,400','text-green-600','#dcfce7'],['Tax Due','18,750','text-blue-600','#dbeafe'],['Score','87/100','text-amber-600','#fef3c7']].map(([l,v,_c,bg],i) => (
                      <g key={l}><rect x={176+i*108} y="106" width="100" height="64" rx="10" fill={bg}/><text x={226+i*108} y="130" textAnchor="middle" fontSize="8" fill="#475569" fontWeight="600">{l}</text><text x={226+i*108} y="152" textAnchor="middle" fontSize="14" fill={_c==="text-green-600"?"#16a34a":_c==="text-blue-600"?"#1d4ed8":"#b45309"} fontWeight="900">{v}</text></g>
                    ))}
                    {[28,45,32,60,50,72,42].map((h,i) => <rect key={i} x={186+i*24} y={316-h} width="18" height={h} rx="3" fill={i===5?"#135bec":"#bfdbfe"}/>)}
                    <line x1="180" y1="318" x2="360" y2="318" stroke="#e2e8f0" strokeWidth="1"/>
                    <rect x="376" y="186" width="124" height="138" rx="10" fill="white" stroke="#e2e8f0" strokeWidth="1"/>
                    {[["VAT Q2","Due 30 Jul","#f59e0b"],["PAYE Jun","Filed","#22c55e"],["CIT Q2","Overdue","#ef4444"]].map(([t,d,c],i)=>(
                      <g key={t}><rect x="384" y={198+i*36} width="108" height="26" rx="6" fill="#f8fafc"/><text x="389" y={213+i*36} fontSize="8" fill="#374151">{t}</text><text x="484" y={213+i*36} textAnchor="end" fontSize="8" fill={c} fontWeight="700">{d}</text></g>
                    ))}
                    <rect x="180" y="334" width="320" height="46" rx="10" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1"/>
                    <circle cx="200" cy="357" r="12" fill="#135bec"/>
                    <text x="200" y="361" textAnchor="middle" fontSize="9" fill="white">AI</text>
                    <text x="218" y="351" fontSize="8" fill="#1e40af" fontWeight="600">TaxMate</text>
                    <text x="218" y="363" fontSize="7.5" fill="#3b82f6">VAT return due in 6 days — file now to avoid penalty</text>
                  </svg>
                </div>
              )
            }
          </div>
        </div>
      </section>

      {/* TICKER — only if CMS has ticker items */}
      {c('ticker_text') && (
        <div className="bg-primary py-3 overflow-hidden">
          <div className="lp-ticker whitespace-nowrap">
            {[...Array(4)].map((_,i) => <span key={i} className="inline-block mr-16 text-xs font-semibold text-white/80">{c('ticker_text')}</span>)}
          </div>
        </div>
      )}

      {/* STATS — only if backend has values */}
      {stats.length > 0 && (
        <section className="lp-section py-12">
          <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-5">
            {stats.map(s => (
              <div key={s.key} className="lp-card rounded-2xl p-5 text-center lp-hover shadow-sm">
                <span className="material-symbols-outlined text-primary text-2xl block mb-2">{s.icon}</span>
                <p className="text-3xl font-black lp-text mb-1">{c(s.key)}</p>
                <p className="text-xs lp-sub font-semibold">{c(s.label_key) || s.label_key}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FEATURES */}
      <section id="features" className="lp-bg py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-black lp-text mb-3">{c('features_title') || 'Built for Ghana Tax Compliance'}</h2>
            {c('features_subtitle') && <p className="lp-sub max-w-lg mx-auto">{c('features_subtitle')}</p>}
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {['calculate|Real-Time Tax Calculation|Automatic VAT, PAYE, CIT and WHT per 2026 GRA guidelines.|from-blue-500 to-cyan-500','smart_toy|TaxMate AI Consultant|Answers Ghana tax questions 24/7. Trained on 2026 GRA laws.|from-violet-500 to-purple-600','savings|Deduction Optimizer|Find every allowable deduction. Never overpay GRA again.|from-green-500 to-emerald-600','receipt_long|GRA-Ready Forms|Auto-fill 2026 GRA forms ready to download or submit online.|from-amber-500 to-orange-500','people|PAYE & Payroll|Compute PAYE across 2026 bands, SSNIT schedules, payslips.|from-pink-500 to-rose-500','health_and_safety|Compliance Health Check|Real-time audit. Catch errors before GRA audits you.|from-cyan-500 to-teal-500'].map(s => {
              const [icon, title, desc, grad] = s.split('|')
              return (
                <div key={title} className="lp-card rounded-2xl p-6 lp-hover shadow-sm group">
                  <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${grad} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-md`}>
                    <span className="material-symbols-outlined text-white">{icon}</span>
                  </div>
                  <h3 className="font-extrabold lp-text mb-2">{title}</h3>
                  <p className="lp-sub text-sm leading-relaxed">{desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS — only rendered if backend has testimonials */}
      {reviews.length > 0 && (
        <section id="testimonials" className="lp-section py-20">
          <div className="max-w-5xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-black lp-text mb-2">{c('testimonials_title') || 'What Our Users Say'}</h2>
              {c('testimonials_subtitle') && <p className="lp-sub">{c('testimonials_subtitle')}</p>}
            </div>
            <div className="relative">
              <div className="lp-card rounded-3xl p-10 text-center max-w-3xl mx-auto shadow-sm border" style={{ minHeight: 240 }}>
                {/* Stars — only shown if rating > 0 */}
                {reviews[activeIdx]?.rating > 0 && (
                  <div className="flex justify-center gap-1 mb-5">
                    {Array.from({ length: reviews[activeIdx].rating }).map((_,i) => (
                      <span key={i} className="material-symbols-outlined text-amber-400 text-xl filled">star</span>
                    ))}
                  </div>
                )}
                <p className="text-slate-700 dark:text-slate-300 text-xl leading-relaxed italic mb-7">"{reviews[activeIdx]?.content}"</p>
                <div className="flex items-center justify-center gap-4">
                  <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center font-black text-white text-xl">
                    {reviews[activeIdx]?.name?.charAt(0) || '?'}
                  </div>
                  <div className="text-left">
                    <p className="font-black lp-text">{reviews[activeIdx]?.name}</p>
                    {reviews[activeIdx]?.role && <p className="text-sm lp-sub">{reviews[activeIdx]?.role}</p>}
                  </div>
                </div>
              </div>
              {reviews.length > 1 && (
                <>
                  <button onClick={() => goTo((activeIdx-1+reviews.length)%reviews.length)} className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-5 w-11 h-11 lp-card rounded-full shadow-md flex items-center justify-center lp-sub hover:text-primary border"><span className="material-symbols-outlined">chevron_left</span></button>
                  <button onClick={() => goTo((activeIdx+1)%reviews.length)} className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-5 w-11 h-11 lp-card rounded-full shadow-md flex items-center justify-center lp-sub hover:text-primary border"><span className="material-symbols-outlined">chevron_right</span></button>
                  <div className="flex justify-center gap-2 mt-6">
                    {reviews.map((_,i) => <button key={i} onClick={() => goTo(i)} className={`rounded-full transition-all ${i===activeIdx?'w-8 h-3 bg-primary':'w-3 h-3 bg-slate-200 dark:bg-slate-700'}`}/>)}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* PRICING — only rendered if backend has active plans with prices */}
      {activePlans.length > 0 && (
        <section id="pricing" className="lp-bg py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-black lp-text mb-3">{c('pricing_title') || 'Simple, Transparent Pricing'}</h2>
              {c('pricing_subtitle') && <p className="lp-sub mb-4">{c('pricing_subtitle')}</p>}
              <div className="inline-flex items-center bg-white dark:bg-slate-800 rounded-full p-1 border border-slate-200 dark:border-slate-700 shadow-sm">
                <button onClick={() => setBillingAnnual(false)} className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all ${!billingAnnual?'bg-primary text-white shadow-md':'lp-sub'}`}>Monthly</button>
                <button onClick={() => setBillingAnnual(true)} className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all flex items-center gap-2 ${billingAnnual?'bg-primary text-white shadow-md':'lp-sub'}`}>
                  Annual <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${billingAnnual?'bg-white/20 text-white':'bg-green-100 text-green-700'}`}>-20%</span>
                </button>
              </div>
            </div>
            <div className={`grid gap-5 items-start ${activePlans.length === 1?'max-w-xs mx-auto':activePlans.length === 2?'md:grid-cols-2 max-w-2xl mx-auto':activePlans.length === 3?'md:grid-cols-3':'md:grid-cols-4'}`}>
              {activePlans.map(p => {
                const price = billingAnnual ? Math.round(p.price_annual/12) : p.price_monthly
                const isEnterprise = p.price_monthly === 0 && p.plan_key !== 'free'
                return (
                  <div key={p.plan_key} className={`rounded-2xl p-6 flex flex-col relative lp-hover shadow-sm border-2 ${p.is_popular ? 'lp-plan-popular border-transparent text-white' : 'lp-card border-slate-200 dark:border-slate-700'}`}>
                    {p.is_popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-900 text-[10px] font-black px-3 py-1 rounded-full shadow-md">MOST POPULAR</div>}
                    <p className={`font-black text-lg mb-1 ${p.is_popular ? 'text-white' : 'lp-text'}`}>{p.name}</p>
                    <p className={`text-2xl font-black mb-1 ${p.is_popular ? 'text-white' : 'lp-text'}`}>
                      {isEnterprise ? 'Custom' : price === 0 ? 'Free' : `GH₵ ${price}`}
                    </p>
                    <p className={`text-xs mb-5 ${p.is_popular ? 'text-blue-100' : 'lp-sub'}`}>
                      {isEnterprise ? 'Contact us' : price === 0 ? 'No monthly fees' : `per month${billingAnnual?', billed annually':''}`}
                    </p>
                    {/* Only show features that exist */}
                    {(p.features || []).length > 0 && (
                      <ul className="space-y-2 flex-1 mb-5">
                        {p.features.map((f: string) => (
                          <li key={f} className="flex items-start gap-2 text-xs">
                            <span className={`material-symbols-outlined text-sm flex-shrink-0 mt-0.5 filled ${p.is_popular ? 'text-blue-200' : 'text-green-500'}`}>check_circle</span>
                            <span className={p.is_popular ? 'text-blue-100' : 'lp-sub'}>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link to={isEnterprise ? '/contact' : '/register'}
                      className={`block text-center py-3 rounded-xl text-sm font-bold transition-all ${p.is_popular ? 'bg-white text-primary hover:bg-blue-50' : 'bg-primary text-white hover:bg-blue-700 shadow-md shadow-primary/20'}`}>
                      {isEnterprise ? 'Contact Sales' : p.plan_key === 'free' ? 'Start Free' : 'Start Free Trial'}
                    </Link>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="lp-section py-20">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="bg-primary rounded-3xl px-8 py-14 relative overflow-hidden shadow-2xl shadow-primary/30">
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
            <div className="relative">
              <h2 className="text-4xl font-black text-white mb-3">{c('cta_title') || 'Ready to File Smarter?'}</h2>
              <p className="text-blue-100 text-lg mb-7">{c('cta_subtitle') || 'Start free today — no credit card needed.'}</p>
              <Link to="/register" className="inline-flex items-center gap-2 bg-white text-primary px-10 py-4 rounded-2xl font-black text-sm shadow-xl hover:bg-blue-50 transition-colors">
                <span className="material-symbols-outlined">rocket_launch</span>Get Started for Free
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lp-bg border-t border-slate-200 dark:border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-10 mb-10">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                {logo ? <img src={logo} alt="TaxSmart GH" className="h-8" />
                  : <><div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center"><span className="material-symbols-outlined text-white">account_balance_wallet</span></div>
                      <span className="font-black lp-text text-base">TaxSmart<span className="text-primary"> GH</span></span></>}
              </div>
              {c('footer_tagline') && <p className="lp-sub text-sm leading-relaxed max-w-xs">{c('footer_tagline')}</p>}
            </div>
            <div>
              <p className="font-black lp-text text-sm mb-4">Product</p>
              <ul className="space-y-2">
                <li><a href="#features" className="lp-sub text-sm hover:text-primary transition-colors">Features</a></li>
                {activePlans.length > 0 && <li><a href="#pricing" className="lp-sub text-sm hover:text-primary transition-colors">Pricing</a></li>}
                <li><Link to="/register" className="lp-sub text-sm hover:text-primary transition-colors">Get Started</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-black lp-text text-sm mb-4">Legal</p>
              <ul className="space-y-2">
                <li><Link to="/policies/terms" className="lp-sub text-sm hover:text-primary transition-colors">Terms of Service</Link></li>
                <li><Link to="/policies/privacy" className="lp-sub text-sm hover:text-primary transition-colors">Privacy Policy</Link></li>
                <li><Link to="/policies/cookie" className="lp-sub text-sm hover:text-primary transition-colors">Cookie Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-200 dark:border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="lp-sub text-xs">&copy; {year} {c('footer_copyright') || 'TaxSmart GH Ltd. All rights reserved.'}</p>
            <button onClick={() => dispatch(toggleDarkMode())} className="flex items-center gap-1.5 text-xs font-semibold lp-sub hover:text-primary transition-colors">
              <span className="material-symbols-outlined text-sm">{darkMode ? 'light_mode' : 'dark_mode'}</span>
              {darkMode ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
export default LandingPage
