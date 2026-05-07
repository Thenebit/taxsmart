import React, { useState, useEffect } from 'react'
import { Icon } from '../../../components/ui'
import { paymentApi, cmsApi } from '../../../services/api'
import { useAppSelector } from '../../../store'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

const SubscriptionPage: React.FC = () => {
  const navigate = useNavigate()
  const { user } = useAppSelector(s => s.auth)
  const [plans, setPlans] = useState<any[]>([])
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly')
  const [paying, setPaying] = useState<string | null>(null)

  const [plansLoading, setPlansLoading] = useState(true)
  useEffect(() => {
    cmsApi.getPlans()
      .then((p: any) => { if (Array.isArray(p)) setPlans(p) })
      .catch(() => {})
      .finally(() => setPlansLoading(false))
  }, [])

  const displayPlans = plans
  const currentPlan = (user?.plan || 'free').toLowerCase()

  const handlePay = async (planKey: string) => {
    if (planKey === 'free') { toast('You are already on the Free plan'); return }
    if (planKey === 'enterprise') { toast('Contact sales@taxsmartgh.com for enterprise pricing'); return }
    if (planKey === currentPlan) { toast('You are already on this plan'); return }
    setPaying(planKey)
    try {
      const res = await paymentApi.initialize({ plan_key: planKey, billing, callback_url: `${window.location.origin}/payment/verify` }) as { authorization_url: string }
      if (res.authorization_url) {
        window.location.href = res.authorization_url
      } else {
        throw new Error('No redirect URL received')
      }
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Payment setup failed'
      if (msg.includes('PAYSTACK_SECRET_KEY') || msg.includes('not configured')) {
        toast.error('Payment gateway not configured yet. Add your Paystack keys to the .env file.')
      } else {
        toast.error(msg)
      }
      setPaying(null)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-end justify-between">
        <div><h1 className="page-title">Subscription Plans</h1><p className="page-subtitle">Current plan: <strong className="text-primary">{currentPlan.charAt(0).toUpperCase() + currentPlan.slice(1)}</strong></p></div>
        <button className="btn-secondary" onClick={() => navigate('/payment/history')}><Icon name="receipt_long" size="sm"/>Payment History</button>
      </div>

      <div className="flex items-center justify-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
        <span className={`text-sm font-bold ${billing === 'monthly' ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>Monthly</span>
        <button onClick={() => setBilling(b => b === 'monthly' ? 'annual' : 'monthly')}
          className={`relative w-12 h-6 rounded-full transition-colors ${billing === 'annual' ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'}`}>
          <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${billing === 'annual' ? 'translate-x-6' : 'translate-x-0.5'}`}/>
        </button>
        <span className={`text-sm font-bold ${billing === 'annual' ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
          Annual <span className="bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400 text-xs font-black px-2 py-0.5 rounded-full ml-1">Save 20%</span>
        </span>
      </div>

      {plansLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"/>
        </div>
      ) : displayPlans.length === 0 ? (
        <div className="card p-12 text-center text-slate-400">
          <span className="material-symbols-outlined text-3xl block mb-3 opacity-40">credit_card_off</span>
          <p className="font-semibold">No plans configured yet</p>
          <p className="text-sm mt-1">The admin needs to configure subscription plans in the Admin Panel.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-4 gap-5">
          {displayPlans.map((p: any) => {
            const price = billing === 'annual' ? Math.round(p.price_annual / 12) : p.price_monthly
            const isEnterprise = p.price_monthly === 0 && p.plan_key !== 'free'
            const isCurrent = p.plan_key === currentPlan
            return (
              <div key={p.plan_key} className={`bg-white dark:bg-slate-900 rounded-2xl p-6 border-2 relative flex flex-col transition-all hover:shadow-lg ${p.is_popular ? 'border-primary ring-2 ring-primary/20 shadow-lg shadow-primary/10' : isCurrent ? 'border-green-400' : 'border-slate-200 dark:border-slate-700'}`}>
                {p.is_popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-black px-3 py-1 rounded-full">MOST POPULAR</div>}
                {isCurrent && !p.is_popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white text-[10px] font-black px-3 py-1 rounded-full">CURRENT PLAN</div>}
                <p className="font-black text-slate-900 dark:text-white text-lg mb-1">{p.name}</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white mb-1">{isEnterprise ? 'Custom' : price === 0 ? 'Free' : `GH₵ ${price}`}</p>
                <p className="text-xs text-slate-400 mb-5">{isEnterprise ? 'Contact us' : price === 0 ? 'No monthly fees' : `per month${billing === 'annual' ? ', billed annually' : ''}`}</p>
                <ul className="space-y-2.5 flex-1 mb-6">
                  {(p.features || []).map((f: string) => (
                    <li key={f} className="flex items-start gap-2 text-xs">
                      <Icon name="check_circle" size="sm" className="text-green-500 flex-shrink-0 mt-0.5" filled/>
                      <span className="text-slate-600 dark:text-slate-400">{f}</span>
                    </li>
                  ))}
                </ul>
                <button onClick={() => handlePay(p.plan_key)} disabled={!!paying || isCurrent}
                  className={`w-full py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-60 ${p.is_popular ? 'bg-primary text-white hover:bg-blue-700' : isCurrent ? 'bg-green-50 dark:bg-green-500/10 text-green-700 dark:text-green-400 border border-green-300 dark:border-green-500/30' : 'border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-primary hover:text-primary'}`}>
                  {paying === p.plan_key ? (
                    <span className="flex items-center justify-center gap-2"><Icon name="autorenew" size="sm" className="animate-spin"/>Redirecting to Paystack...</span>
                  ) : isCurrent ? '✓ Current Plan'
                    : isEnterprise ? 'Contact Sales'
                    : p.plan_key === 'free' ? 'Downgrade to Free'
                    : 'Subscribe — Pay with Paystack'}
                </button>
              </div>
            )
          })}
        </div>
      )}

      <div className="card p-5 bg-blue-50 dark:bg-blue-500/10 border-blue-100 dark:border-blue-500/20">
        <div className="flex items-start gap-3">
          <Icon name="info" size="sm" className="text-blue-500 mt-0.5 flex-shrink-0" filled/>
          <div>
            <p className="font-bold text-blue-800 dark:text-blue-300 text-sm">Secure payments via Paystack</p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Your card details are never stored on our servers. Paystack is Ghana's leading payment processor, PCI DSS compliant. Payments in GHS.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
export default SubscriptionPage
