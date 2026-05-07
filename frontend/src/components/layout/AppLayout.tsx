import React, { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../store'
import { logoutUser } from '../../store/slices/authSlice'
import { toggleSidebar, toggleDarkMode } from '../../store/slices/uiSlice'
import { Icon, Dropdown } from '../ui'
import { cn } from '../../utils/helpers'

const navGroups = [
  {
    items: [
      { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
      { path: '/accounting', icon: 'payments', label: 'Accounting' },
    ]
  },
  {
    label: 'Tax Compliance',
    items: [
      { path: '/tax', icon: 'calculate', label: 'Tax Engine' },
      { path: '/vat', icon: 'receipt_long', label: 'VAT Returns' },
      { path: '/cit', icon: 'account_balance', label: 'Corporate Tax' },
      { path: '/paye', icon: 'people', label: 'PAYE Payroll' },
      { path: '/wht', icon: 'description', label: 'Withholding Tax' },
    ]
  },
  {
    label: 'AI Tools',
    items: [
      { path: '/ai/consultant', icon: 'smart_toy', label: 'AI Consultant' },
      { path: '/ai/drafter', icon: 'auto_fix_high', label: 'Document Drafter' },
    ]
  },
  {
    label: 'Management',
    items: [
      { path: '/health', icon: 'health_and_safety', label: 'Health Check' },
      { path: '/documents', icon: 'folder_open', label: 'Documents' },
      { path: '/reports', icon: 'bar_chart', label: 'Reports' },
      { path: '/calendar', icon: 'calendar_month', label: 'Tax Calendar' },
      { path: '/forms', icon: 'article', label: 'Forms & Notices' },
    ]
  },
  {
    label: 'Learn',
    items: [
      { path: '/education', icon: 'school', label: 'Education & CPD' },
      { path: '/community', icon: 'forum', label: 'Community' },
    ]
  },
]

const Sidebar: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { user } = useAppSelector(s => s.auth)
  const { sidebarOpen } = useAppSelector(s => s.ui)

  return (
    <aside className={cn('flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 shrink-0', sidebarOpen ? 'w-64' : 'w-16')}>
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800">
        {sidebarOpen && (
          <div className="flex items-center gap-2.5">
            <div className="bg-primary rounded-xl p-1.5"><Icon name="account_balance_wallet" className="text-white" size="sm" /></div>
            <span className="font-extrabold text-primary text-sm tracking-tight">TAXSMART GH</span>
          </div>
        )}
        <button onClick={() => dispatch(toggleSidebar())} className="btn-ghost p-1.5 ml-auto">
          <Icon name={sidebarOpen ? 'menu_open' : 'menu'} size="sm" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {navGroups.map((group, gi) => (
          <div key={gi}>
            {sidebarOpen && group.label && (
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest px-3 mb-1">{group.label}</p>
            )}
            <div className="space-y-0.5">
              {group.items.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={!sidebarOpen ? item.label : undefined}
                  className={({ isActive }) => cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-primary text-white shadow-sm shadow-primary/20'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  )}
                >
                  <Icon name={item.icon} size="sm" />
                  {sidebarOpen && <span>{item.label}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="border-t border-slate-100 dark:border-slate-800 p-3 space-y-1">
        {[
          { path: '/notifications', icon: 'notifications', label: 'Notifications' },
          { path: '/settings', icon: 'settings', label: 'Settings' },
        ].map(item => (
          <NavLink key={item.path} to={item.path}
            className={({ isActive }) => cn('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors', isActive ? 'bg-primary text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800')}>
            <Icon name={item.icon} size="sm" />
            {sidebarOpen && <span>{item.label}</span>}
          </NavLink>
        ))}

        {/* User */}
        {sidebarOpen && (
          <div className="flex items-center gap-3 pt-2 px-1 mt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shrink-0">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate">{user?.full_name}</p>
              <p className="text-[10px] text-slate-400 truncate capitalize">{user?.role?.replace(/_/g,' ')}</p>
            </div>
            <button onClick={() => dispatch(logoutUser()).then(() => navigate('/login'))} className="text-slate-400 hover:text-red-500 transition-colors" title="Sign out">
              <Icon name="logout" size="sm" />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}

const TopHeader: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { user } = useAppSelector(s => s.auth)
  const { darkMode } = useAppSelector(s => s.ui)
  const adminSlug = import.meta.env.VITE_ADMIN_SLUG || 'txsmrt-gh-mgmt'

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6 shrink-0 z-30">
      <div className="flex items-center gap-3 w-72">
        <div className="relative flex-1">
          <Icon name="search" size="sm" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input placeholder="Search..." className="w-full pl-9 pr-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-slate-400" />
        </div>
      </div>
      <div className="flex items-center gap-1">
        <button onClick={() => dispatch(toggleDarkMode())} className="btn-ghost p-2">
          <Icon name={darkMode ? 'light_mode' : 'dark_mode'} size="sm" />
        </button>
        <button onClick={() => navigate('/notifications')} className="btn-ghost p-2 relative">
          <Icon name="notifications" size="sm" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
        </button>
        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
        <Dropdown
          align="right"
          trigger={
            <div className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl px-2 py-1.5 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <span className="text-sm font-bold hidden sm:block">{user?.full_name?.split(' ')[0]}</span>
              <Icon name="expand_more" size="sm" className="text-slate-400" />
            </div>
          }
          items={[
            { label: 'My Profile', icon: 'person', onClick: () => navigate('/profile') },
            { label: 'Settings', icon: 'settings', onClick: () => navigate('/settings') },
            { label: 'Subscription', icon: 'credit_card', onClick: () => navigate('/subscription') },
            ...(['admin','super_admin'].includes(user?.role||'') ? [{ label: 'Admin Panel', icon: 'admin_panel_settings', onClick: () => navigate(`/${adminSlug}`) }] : []),
            { label: '', icon: '', onClick: () => {}, divider: true },
            { label: 'Sign Out', icon: 'logout', onClick: () => dispatch(logoutUser()).then(() => navigate('/login')), danger: true },
          ]}
        />
      </div>
    </header>
  )
}

const AppLayout: React.FC = () => (
  <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 font-display">
    <Sidebar />
    <div className="flex-1 flex flex-col overflow-hidden min-w-0">
      <TopHeader />
      <main className="flex-1 overflow-y-auto p-6 lg:p-8"><Outlet /></main>
    </div>
  </div>
)

export default AppLayout
