import React from 'react'
import {Outlet,NavLink,useNavigate} from 'react-router-dom'
import {useAppDispatch,useAppSelector} from '../../../store'
import {logoutUser} from '../../../store/slices/authSlice'
import {toggleDarkMode} from '../../../store/slices/uiSlice'
import {Icon} from '../../../components/ui'
import {cn} from '../../../utils/helpers'

const SLUG = import.meta.env.VITE_ADMIN_SLUG || 'txsmrt-gh-mgmt'

// roles:[] = accessible by those roles only. No roles key = all admin roles.
const nav = [
  {path:'',icon:'dashboard',label:'Overview',end:true},
  {path:'contacts',icon:'mail',label:'Contact Messages'},
  {path:'audit',icon:'security',label:'Audit Logs'},
  {path:'cms',icon:'edit_note',label:'Content Manager',roles:['admin','super_admin']},
  {path:'media',icon:'perm_media',label:'Media Manager',roles:['admin','super_admin']},
  {path:'users',icon:'manage_accounts',label:'Users',roles:['admin','super_admin']},
  {path:'plans',icon:'credit_card',label:'Subscription Plans',roles:['admin','super_admin']},
  {path:'testimonials',icon:'format_quote',label:'Testimonials',roles:['admin','super_admin']},
  {path:'policies',icon:'policy',label:'Policies & Legal',roles:['admin','super_admin']},
  {path:'tax-laws',icon:'gavel',label:'GRA Tax Laws',roles:['admin','super_admin']},
  {path:'tax-rates',icon:'percent',label:'Tax Rates Manager',roles:['admin','super_admin']},
  {path:'notifications',icon:'notifications_active',label:'Send Notifications',roles:['admin','super_admin']},
  {path:'refunds',icon:'currency_exchange',label:'Refund Requests',roles:['admin','super_admin']},
  {path:'theme',icon:'palette',label:'Theme & Colors',roles:['admin','super_admin']},
  {path:'revenue',icon:'bar_chart',label:'Revenue Stats',roles:['admin','super_admin']},
]

interface Props { adminSlug: string }
const AdminLayout: React.FC<Props> = ({adminSlug}) => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const {user} = useAppSelector(s=>s.auth)
  const {darkMode} = useAppSelector(s=>s.ui)
  const isSuperAdmin = user?.role === 'super_admin'

  return (
    <div className="flex h-screen overflow-hidden font-display bg-slate-950">
      <aside className="w-64 bg-slate-900 flex flex-col">
        <div className="p-5 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="bg-primary rounded-xl p-2"><Icon name="shield" className="text-white" size="sm"/></div>
            <div><p className="font-extrabold text-white text-sm">TAXSMART GH</p><p className="text-[10px] text-slate-400 uppercase tracking-widest">{isSuperAdmin?'Super Admin':'Admin Console'}</p></div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {nav.filter(n => {
              if (!('roles' in n)) return true
              const r = (user?.role || '').toLowerCase()
              return (n as any).roles.includes(r)
            }).map(n=>(
            <NavLink key={n.path} to={`/${adminSlug}${n.path?'/'+n.path:''}`} end={n.end}
              className={({isActive})=>cn('flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                isActive?'bg-primary text-white':'text-slate-400 hover:bg-slate-800 hover:text-white')}>
              <Icon name={n.icon} size="sm"/>{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-700/50 space-y-1">
          <button onClick={()=>navigate('/dashboard')} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white text-sm transition-colors">
            <Icon name="exit_to_app" size="sm"/>Client Portal
          </button>
          <button onClick={()=>dispatch(logoutUser()).then(()=>navigate(`/${adminSlug}/login`))} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:text-red-400 text-sm transition-colors">
            <Icon name="logout" size="sm"/>Sign Out
          </button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 bg-slate-900 border-b border-slate-700/50 flex items-center justify-between px-6">
          <h1 className="text-sm font-bold text-slate-300">Admin Console</h1>
          <div className="flex items-center gap-3">
            <button onClick={()=>dispatch(toggleDarkMode())} className="text-slate-400 hover:text-white transition-colors"><Icon name={darkMode?'light_mode':'dark_mode'} size="sm"/></button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center text-white text-xs font-bold">{user?.full_name?.charAt(0)||'A'}</div>
              <span className="text-sm font-semibold text-slate-300">{user?.full_name?.split(' ')[0]}</span>
              {isSuperAdmin&&<span className="badge-danger text-[10px]">SUPER ADMIN</span>}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6">
          <Outlet/>
        </main>
      </div>
    </div>
  )
}
export default AdminLayout
