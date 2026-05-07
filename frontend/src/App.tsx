import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAppSelector, useAppDispatch } from './store'
import { initializeAuth } from './store/slices/authSlice'
import { toggleDarkMode } from './store/slices/uiSlice'

import AppLayout from './components/layout/AppLayout'
import AdminLayout from './pages/portal/admin/AdminLayout'

import LandingPage from './pages/home/LandingPage'
import AboutPage from './pages/home/AboutPage'
import { ContactPage } from './pages/home/AboutPage'
import PolicyPage from './pages/home/PolicyPage'
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from './pages/auth/AuthPages'

import DashboardPage from './pages/portal/dashboard/DashboardPage'
import AccountingPage from './pages/portal/accounting/AccountingPage'
import TaxEnginePage from './pages/portal/tax/TaxEnginePage'
import VATReturnPage from './pages/portal/vat/VATReturnPage'
import CITPage from './pages/portal/cit/CITPage'
import WHTPage from './pages/portal/wht/WHTPage'
import PAYEPage from './pages/portal/paye/PAYEPage'
import AIConsultantPage from './pages/portal/ai/AIConsultantPage'
import AIDocumentDrafterPage from './pages/portal/ai/AIDocumentDrafterPage'
import HealthCheckPage from './pages/portal/health/HealthCheckPage'
import EducationPage from './pages/portal/education/EducationPage'
import ReportsPage from './pages/portal/reports/ReportsPage'
import TaxCalendarPage from './pages/portal/reports/TaxCalendarPage'
import FormsPage from './pages/portal/reports/FormsPage'
import DocumentsPage from './pages/portal/documents/DocumentsPage'
import CommunityPage from './pages/portal/community/CommunityPage'
import SettingsPage from './pages/portal/settings/SettingsPage'
import ProfilePage from './pages/portal/settings/ProfilePage'
import NotificationsPage from './pages/portal/notifications/NotificationsPage'
import SubscriptionPage from './pages/portal/settings/SubscriptionPage'
import PaymentVerifyPage from './pages/portal/settings/PaymentVerifyPage'

import AdminDashboardPage from './pages/portal/admin/AdminDashboardPage'
import AdminCMSPage from './pages/portal/admin/AdminCMSPage'
import AdminUsersPage from './pages/portal/admin/AdminUsersPage'
import AdminPlansPage from './pages/portal/admin/AdminPlansPage'
import AdminTestimonialsPage from './pages/portal/admin/AdminTestimonialsPage'
import AdminPoliciesPage from './pages/portal/admin/AdminPoliciesPage'
import AdminAuditPage from './pages/portal/admin/AdminAuditPage'
import AdminRefundsPage from './pages/portal/admin/AdminRefundsPage'
import AdminTaxLawsPage from './pages/portal/admin/AdminTaxLawsPage'
import AdminContactPage from './pages/portal/admin/AdminContactPage'
import AdminTaxRatesPage from './pages/portal/admin/AdminTaxRatesPage'
import AdminRevenueStats from './pages/portal/admin/AdminRevenueStats'
import AdminThemePage from './pages/portal/admin/AdminThemePage'
import AdminNotificationsPage from './pages/portal/admin/AdminNotificationsPage'
import AdminMediaPage from './pages/portal/admin/AdminMediaPage'
import AdminLoginPage from './pages/portal/admin/AdminLoginPage'

const ADMIN_SLUG = import.meta.env.VITE_ADMIN_SLUG || 'txsmrt-gh-mgmt'

const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ children, adminOnly }) => {
  const { isAuthenticated, user } = useAppSelector(s => s.auth)
  if (!isAuthenticated) {
    if (adminOnly) return <Navigate to={`/${ADMIN_SLUG}/login`} replace />
    return <Navigate to="/login" replace />
  }
  const r = (user?.role || '').toLowerCase()
  if (adminOnly && !['admin', 'super_admin', 'viewer', 'accountant'].includes(r)) {
    return <Navigate to={`/${ADMIN_SLUG}/login`} replace />
  }
  return <>{children}</>
}

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAppSelector(s => s.auth)
  if (isAuthenticated) {
    const role = (user?.role || '').toLowerCase()
    if (role.includes('admin') || role === 'viewer' || role === 'accountant') return <Navigate to={`/${ADMIN_SLUG}`} replace />
    return <Navigate to="/dashboard" replace />
  }
  return <>{children}</>
}

const App: React.FC = () => {
  const dispatch = useAppDispatch()
  const { darkMode } = useAppSelector(s => s.ui)

  useEffect(() => { dispatch(initializeAuth()) }, [dispatch])
  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }, [darkMode])

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{
        duration: 4000,
        style: { fontFamily: 'Manrope, sans-serif', fontSize: '13px', fontWeight: 600, borderRadius: '10px' },
        success: { iconTheme: { primary: '#135bec', secondary: '#fff' } },
      }} />
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/policies/:type" element={<PolicyPage />} />
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
        <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
        <Route path="/reset-password/:token" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />

        {/* Portal */}
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/accounting" element={<AccountingPage />} />
          <Route path="/tax" element={<TaxEnginePage />} />
          <Route path="/vat" element={<VATReturnPage />} />
          <Route path="/cit" element={<CITPage />} />
          <Route path="/wht" element={<WHTPage />} />
          <Route path="/paye" element={<PAYEPage />} />
          <Route path="/ai/consultant" element={<AIConsultantPage />} />
          <Route path="/ai/drafter" element={<AIDocumentDrafterPage />} />
          <Route path="/health" element={<HealthCheckPage />} />
          <Route path="/education" element={<EducationPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/calendar" element={<TaxCalendarPage />} />
          <Route path="/forms" element={<FormsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/subscription" element={<SubscriptionPage />} />
          <Route path="/payment/verify" element={<PaymentVerifyPage />} />
        </Route>

        {/* Admin login — public, no auth required */}
        <Route path={`/${ADMIN_SLUG}/login`} element={<AdminLoginPage />} />

        {/* Admin portal — protected, admin only */}
        <Route path={`/${ADMIN_SLUG}/*`} element={<ProtectedRoute adminOnly><AdminLayout adminSlug={ADMIN_SLUG} /></ProtectedRoute>}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="cms" element={<AdminCMSPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="plans" element={<AdminPlansPage />} />
          <Route path="testimonials" element={<AdminTestimonialsPage />} />
          <Route path="policies" element={<AdminPoliciesPage />} />
          <Route path="audit" element={<AdminAuditPage />} />
          <Route path="refunds" element={<AdminRefundsPage />} />
          <Route path="tax-laws" element={<AdminTaxLawsPage />} />
          <Route path="contacts" element={<AdminContactPage />} />
          <Route path="tax-rates" element={<AdminTaxRatesPage />} />
          <Route path="revenue" element={<AdminRevenueStats />} />
          <Route path="theme" element={<AdminThemePage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="media" element={<AdminMediaPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
export default App
