import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../../../store'
import { loginUser, clearError } from '../../../store/slices/authSlice'
import { logoutUser } from '../../../store/slices/authSlice'
import { toggleDarkMode } from '../../../store/slices/uiSlice'
import toast from 'react-hot-toast'

const ADMIN_SLUG = import.meta.env.VITE_ADMIN_SLUG || 'txsmrt-gh-mgmt'

const AdminLoginPage: React.FC = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isLoading, isAuthenticated, user } = useAppSelector(s => s.auth)
  const { darkMode } = useAppSelector(s => s.ui)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [localError, setLocalError] = useState('')

  // If already authenticated as admin, redirect immediately
  useEffect(() => {
    if (isAuthenticated && user) {
      const role = (user.role || '').toLowerCase()
      if (role.includes('admin') || role === 'viewer' || role === 'accountant') {
        navigate(`/${ADMIN_SLUG}`, { replace: true })
      }
    }
  }, []) // Only on mount — NOT on every auth state change

  useEffect(() => { dispatch(clearError()) }, [dispatch])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError('')
    dispatch(clearError())

    const res = await dispatch(loginUser({ email, password }))

    if (loginUser.fulfilled.match(res)) {
      const u = res.payload as { role: string }
      const role = (u.role || '').toUpperCase()
      if (role.includes('ADMIN') || role === 'VIEWER' || role === 'ACCOUNTANT') {
        toast.success('Welcome to TaxSmart GH Admin')
        navigate(`/${ADMIN_SLUG}`, { replace: true })
      } else {
        // Not an admin — log them back out and show error, STAY on this page
        await dispatch(logoutUser())
        setLocalError('Access denied. Your account does not have admin access. Contact the super admin.')
      }
    } else {
      // Login failed (wrong credentials) — the redux error will show via localError
      const payload = res.payload as string | undefined
      setLocalError(payload || 'Invalid email or password. Please try again.')
    }
  }

  const displayError = localError

  return (
    <div className={`min-h-screen flex items-center justify-center px-4 ${darkMode ? 'dark' : ''} bg-slate-950`}
      style={{ fontFamily: "'Manrope','Inter',sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800;900&display=swap');`}</style>

      <button onClick={() => dispatch(toggleDarkMode())}
        className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
        <span className="material-symbols-outlined text-lg">{darkMode ? 'light_mode' : 'dark_mode'}</span>
      </button>

      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center shadow-xl shadow-primary/30">
              <span className="material-symbols-outlined text-white text-2xl">shield</span>
            </div>
            <div className="text-left">
              <p className="font-black text-white text-xl leading-none">TaxSmart GH</p>
              <p className="text-primary text-xs font-bold tracking-widest mt-0.5">ADMIN PORTAL</p>
            </div>
          </div>
          <h1 className="text-2xl font-black text-white mb-1">Administrator Login</h1>
          <p className="text-slate-400 text-sm">Restricted access. Authorised personnel only.</p>
        </div>

        {/* Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">

          {/* Error stays on this page — never redirects on error */}
          {displayError && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex gap-3 mb-5">
              <span className="material-symbols-outlined text-red-400 text-lg flex-shrink-0 filled">error</span>
              <p className="text-sm text-red-400 font-semibold">{displayError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Admin Email
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-lg">
                  admin_panel_settings
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 pl-11 pr-4 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
                  placeholder="Enter admin email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setLocalError('') }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-lg">
                  lock
                </span>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 pl-11 pr-11 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setLocalError('') }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(p => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  <span className="material-symbols-outlined text-lg">
                    {showPw ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-primary hover:bg-blue-600 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-primary/25 disabled:opacity-60 disabled:cursor-not-allowed mt-2">
              {isLoading
                ? <><span className="material-symbols-outlined text-sm animate-spin">autorenew</span>Signing in...</>
                : <><span className="material-symbols-outlined text-sm">login</span>Sign In to Admin Panel</>
              }
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-between">
            <Link to="/login"
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">arrow_back</span>Customer Login
            </Link>
            <Link to="/"
              className="text-xs text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">home</span>Home
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 mt-6">
          Unauthorised access attempts are logged and reported.
        </p>
      </div>
    </div>
  )
}

export default AdminLoginPage
