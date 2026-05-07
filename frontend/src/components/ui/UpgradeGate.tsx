/**
 * UpgradeGate — wraps any feature that requires a higher plan.
 * Shows a paywall modal when the user's plan is insufficient.
 */
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppSelector } from '../../store'

const PLAN_LEVELS: Record<string, number> = { free: 0, freelancer: 1, pro: 2, enterprise: 3 }
const PLAN_COLORS: Record<string, string> = {
  free: 'bg-slate-100 text-slate-700',
  freelancer: 'bg-blue-100 text-blue-700',
  pro: 'bg-violet-100 text-violet-700',
  enterprise: 'bg-amber-100 text-amber-700',
}
const PLAN_ICONS: Record<string, string> = {
  free: 'person',
  freelancer: 'work',
  pro: 'business_center',
  enterprise: 'corporate_fare',
}

interface UpgradeGateProps {
  requiredPlan: 'freelancer' | 'pro' | 'enterprise'
  featureName: string
  children: React.ReactNode
}

export const UpgradeGate: React.FC<UpgradeGateProps> = ({ requiredPlan, featureName, children }) => {
  const [showModal, setShowModal] = useState(false)
  const { user } = useAppSelector(s => s.auth)
  const navigate = useNavigate()

  const userPlan = (user?.plan || 'free').toLowerCase()
  const userLevel = PLAN_LEVELS[userPlan] ?? 0
  const requiredLevel = PLAN_LEVELS[requiredPlan] ?? 1
  const hasAccess = userLevel >= requiredLevel

  if (hasAccess) return <>{children}</>

  const planFeatures: Record<string, string[]> = {
    freelancer: ['Unlimited tax returns', 'AI Tax Assistant (TaxMate)', 'PAYE & VAT support', 'Deduction optimizer', 'Document storage 5GB'],
    pro: ['Client management', 'Bulk tax processing', 'Team collaboration', 'API access', 'Priority support'],
    enterprise: ['Unlimited members', 'Custom integrations', 'Dedicated account rep', 'SLA agreement'],
  }

  return (
    <>
      {/* Locked overlay on child */}
      <div className="relative group cursor-pointer" onClick={() => setShowModal(true)}>
        <div className="pointer-events-none opacity-40 select-none">{children}</div>
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-xl border-2 border-dashed border-primary/40 opacity-0 group-hover:opacity-100 transition-all">
          <span className="material-symbols-outlined text-primary text-3xl mb-2">lock</span>
          <p className="text-sm font-bold text-primary">Upgrade to {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{featureName} requires this plan</p>
        </div>
        {/* Lock badge */}
        <div className="absolute top-2 right-2 bg-primary text-white text-[10px] font-black px-2 py-1 rounded-full flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">lock</span>
          {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)}+
        </div>
      </div>

      {/* Upgrade Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="bg-gradient-to-br from-primary to-violet-600 p-8 text-center relative">
              <div className="absolute top-4 right-4">
                <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors">
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-outlined text-white text-3xl">{PLAN_ICONS[requiredPlan]}</span>
              </div>
              <h2 className="text-2xl font-black text-white mb-1">Upgrade Required</h2>
              <p className="text-blue-100 text-sm"><strong>{featureName}</strong> requires the <strong className="text-white">{requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)}</strong> plan</p>
            </div>

            {/* Body */}
            <div className="p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className={`px-3 py-1.5 rounded-full text-xs font-black ${PLAN_COLORS[userPlan]}`}>
                  Current: {userPlan.charAt(0).toUpperCase() + userPlan.slice(1)}
                </div>
                <span className="material-symbols-outlined text-slate-400">arrow_forward</span>
                <div className={`px-3 py-1.5 rounded-full text-xs font-black ${PLAN_COLORS[requiredPlan]}`}>
                  Needed: {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)}
                </div>
              </div>

              <p className="text-sm font-bold text-slate-900 dark:text-white mb-3">What you'll unlock:</p>
              <ul className="space-y-2 mb-6">
                {(planFeatures[requiredPlan] || []).map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <span className="material-symbols-outlined text-green-500 text-sm mt-0.5 filled">check_circle</span>{f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => { setShowModal(false); navigate('/subscription') }}
                className="w-full bg-primary hover:bg-blue-700 text-white font-black py-3.5 rounded-xl text-sm transition-all shadow-lg shadow-primary/25 flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-sm">rocket_launch</span>
                Upgrade to {requiredPlan.charAt(0).toUpperCase() + requiredPlan.slice(1)} Plan
              </button>
              <button onClick={() => setShowModal(false)} className="w-full mt-3 py-3 rounded-xl text-sm font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors">
                Maybe later
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// Hook for programmatic access checks
export const usePlanAccess = () => {
  const { user } = useAppSelector(s => s.auth)
  const userPlan = (user?.plan || 'free').toLowerCase()
  const userLevel = PLAN_LEVELS[userPlan] ?? 0

  return {
    plan: userPlan,
    canAccess: (required: string) => userLevel >= (PLAN_LEVELS[required] ?? 0),
    isAtLeast: (plan: string) => userLevel >= (PLAN_LEVELS[plan] ?? 0),
    isFree: userLevel === 0,
    isFreelancer: userLevel >= 1,
    isPro: userLevel >= 2,
    isEnterprise: userLevel >= 3,
  }
}

export default UpgradeGate
