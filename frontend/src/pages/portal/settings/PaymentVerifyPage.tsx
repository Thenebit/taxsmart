import React,{useEffect,useState} from 'react'
import {useNavigate,useSearchParams} from 'react-router-dom'
import {Icon} from '../../../components/ui'
import {paymentApi} from '../../../services/api'
const PaymentVerifyPage:React.FC=()=>{
  const navigate=useNavigate()
  const [params]=useSearchParams()
  const ref=params.get('reference')
  const [status,setStatus]=useState<'loading'|'success'|'failed'>('loading')
  useEffect(()=>{
    if(!ref){setStatus('failed');return}
    paymentApi.verify(ref).then(()=>setStatus('success')).catch(()=>setStatus('failed'))
  },[ref])
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="card p-12 text-center max-w-md w-full">
        {status==='loading'&&<><div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-6"/><h2 className="text-xl font-bold">Verifying Payment...</h2><p className="text-slate-500 mt-2">Please wait while we confirm your payment.</p></>}
        {status==='success'&&<><div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6"><Icon name="check_circle" className="text-green-500" size="xl" filled/></div><h2 className="text-xl font-bold text-slate-900 dark:text-white">Payment Successful!</h2><p className="text-slate-500 mt-2 mb-6">Your subscription has been activated. Welcome to TaxSmart GH!</p><button className="btn-primary mx-auto" onClick={()=>navigate('/dashboard')}>Go to Dashboard</button></>}
        {status==='failed'&&<><div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6"><Icon name="error" className="text-red-500" size="xl" filled/></div><h2 className="text-xl font-bold">Payment Failed</h2><p className="text-slate-500 mt-2 mb-6">We could not verify your payment. Please try again or contact support.</p><div className="flex gap-3 justify-center"><button className="btn-secondary" onClick={()=>navigate('/subscription')}>Try Again</button><button className="btn-primary" onClick={()=>navigate('/dashboard')}>Back to Dashboard</button></div></>}
      </div>
    </div>
  )
}
export default PaymentVerifyPage