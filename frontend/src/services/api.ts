/**
 * TaxSmart GH -- Production API Client
 * All calls go to FastAPI backend. Auth tokens managed automatically.
 */
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1'

class ApiClient {
  private client: AxiosInstance
  private refreshing = false
  private refreshQueue: Array<(token: string) => void> = []

  constructor() {
    this.client = axios.create({
      baseURL: BASE_URL,
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' },
    })

    // Attach token to every request
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('ts_access_token')
      if (token) config.headers.Authorization = `Bearer ${token}`
      return config
    })

    // Handle 401 -- refresh token or logout
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const original = error.config
        if (error.response?.status === 401 && !original._retry) {
          original._retry = true
          try {
            const newToken = await this.refreshAccessToken()
            original.headers.Authorization = `Bearer ${newToken}`
            return this.client(original)
          } catch {
            this.logout()
            window.location.href = '/login'
          }
        }
        return Promise.reject(error)
      }
    )
  }

  private async refreshAccessToken(): Promise<string> {
    if (this.refreshing) {
      return new Promise((resolve) => this.refreshQueue.push(resolve))
    }
    this.refreshing = true
    const refreshToken = localStorage.getItem('ts_refresh_token')
    if (!refreshToken) throw new Error('No refresh token')

    const res = await axios.post(`${BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
    const { access_token, refresh_token } = res.data
    localStorage.setItem('ts_access_token', access_token)
    localStorage.setItem('ts_refresh_token', refresh_token)
    this.refreshQueue.forEach((cb) => cb(access_token))
    this.refreshQueue = []
    this.refreshing = false
    return access_token
  }

  logout() {
    localStorage.removeItem('ts_access_token')
    localStorage.removeItem('ts_refresh_token')
    localStorage.removeItem('ts_user')
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.client.get<T>(url, config)
    return res.data
  }
  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const res = await this.client.post<T>(url, data, config)
    return res.data
  }
  async put<T>(url: string, data?: unknown): Promise<T> {
    const res = await this.client.put<T>(url, data)
    return res.data
  }
  async patch<T>(url: string, data?: unknown): Promise<T> {
    const res = await this.client.patch<T>(url, data)
    return res.data
  }
  async delete<T>(url: string): Promise<T> {
    const res = await this.client.delete<T>(url)
    return res.data
  }
  async upload<T>(url: string, formData: FormData): Promise<T> {
    const res = await this.client.post<T>(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data
  }
}

export const api = new ApiClient()

// ─── Service modules ──────────────────────────────────────────────────────────
export const authApi = {
  register: (d: unknown) => api.post('/auth/register', d),
  login: (email: string, password: string) => api.post<{ access_token: string; refresh_token: string; user: unknown }>('/auth/login', { email, password }),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, new_password: string) => api.post('/auth/reset-password', { token, new_password }),
  verifyEmail: (token: string) => api.get(`/auth/verify-email/${token}`),
  refreshToken: (refresh_token: string) => api.post('/auth/refresh', { refresh_token }),
}

export const cmsApi = {
  getAll: () => api.get<Record<string, { value: string; type: string; metadata: unknown }>>('/cms/content'),
  getSection: (s: string) => api.get(`/cms/content/${s}`),
  getPlans: () => api.get('/cms/plans'),
  getTestimonials: () => api.get('/cms/testimonials'),
  getAssets: () => api.get('/cms/assets'),
  uploadAsset: (form: FormData) => api.upload('/cms/assets', form),
  deleteAsset: (key: string) => api.delete(`/cms/assets/${key}`),
  getPolicy: (type: string) => api.get(`/cms/policies/${type}`),
  updatePolicy: (type: string, data: unknown) => api.put(`/cms/policies/${type}`, data),
  submitContact: (d: unknown) => api.post('/cms/contact', d),
}

export const businessApi = {
  get: () => api.get('/business/'),
  update: (d: unknown) => api.patch('/business/', d),
}

export const transactionApi = {
  list: (p?: unknown) => api.get('/transactions/', { params: p } as AxiosRequestConfig),
  create: (d: unknown) => api.post('/transactions/', d),
  update: (id: string, d: unknown) => api.put(`/transactions/${id}`, d),
  delete: (id: string) => api.delete(`/transactions/${id}`),
  import: (file: File) => { const f = new FormData(); f.append('file', file); return api.upload('/transactions/import', f) },
  downloadTemplate: () => window.open(`${BASE_URL}/transactions/template/csv`, '_blank'),
  exportCsv: () => window.open(`${BASE_URL}/transactions/export/csv`, '_blank'),
}

export const taxApi = {
  list: () => api.get('/tax/'),
  create: (d: unknown) => api.post('/tax/', d),
}

export const employeeApi = {
  list: () => api.get('/employees/'),
  create: (d: unknown) => api.post('/employees/', d),
  update: (id: string, d: unknown) => api.put(`/employees/${id}`, d),
}

export const paymentApi = {
  initializeGuest: (data: unknown) => api.post('/payments/initialize-guest', data),
  initialize: (d: unknown) => api.post('/payments/initialize', d),
  verify: (ref: string) => api.get(`/payments/verify/${ref}`),
  history: () => api.get('/payments/history'),
}

export const aiApi = {
  chat: (d: unknown) => api.post('/ai/chat', d),
  sessions: () => api.get('/ai/sessions'),
  session: (id: string) => api.get(`/ai/sessions/${id}`),
}

export const documentApi = {
  list: () => api.get('/documents/'),
  upload: (file: File, meta: Record<string, unknown>) => {
    const f = new FormData()
    f.append('file', file)
    Object.entries(meta).forEach(([k, v]) => f.append(k, String(v)))
    return api.upload('/documents/', f)
  },
  delete: (id: string) => api.delete(`/documents/${id}`),
  download: (id: string) => api.get(`/documents/${id}/download`),
}

export const notificationApi = {
  list: () => api.get('/notifications/'),
  markRead: (id: string) => api.patch(`/notifications/${id}`, { is_read: true }),
  markAllRead: () => api.post('/notifications/mark-all-read'),
  delete: (id: string) => api.delete(`/notifications/${id}`),
  adminSend: (data: unknown) => api.post('/notifications/admin/send', data),
  adminStats: () => api.get('/notifications/admin/stats'),
}

export const userApi = {
  me: () => api.get('/users/me'),
  updateProfile: (d: unknown) => api.patch('/users/me', d),
  changePassword: (d: unknown) => api.post('/users/me/change-password', d),
  uploadAvatar: (file: File) => { const f = new FormData(); f.append('file', file); return api.upload('/users/me/avatar', f) },
}

// Admin API (all use /admin prefix internally -- ADMIN_SLUG is only the frontend route)
export const adminApi = {
  revenueStats: (period: string) => api.get('/admin/revenue-stats', { params: { period } }),
  createAdminUser: (data: unknown) => api.post('/admin/create-admin', data),
  updateUserRole: (id: string, role: string) => api.put(`/admin/users/${id}/role`, { role }),
  contactMessages: () => api.get('/admin/contacts'),
  getTheme: () => api.get('/cms/theme'),
  saveTheme: (data: unknown) => api.put('/cms/theme', data),
  stats: () => api.get('/admin/stats'),
  users: (p?: unknown) => api.get('/admin/users', { params: p } as AxiosRequestConfig),
  toggleUser: (id: string, d: unknown) => api.patch(`/admin/users/${id}/status`, d),
  cms: {
    getAll: () => api.get('/admin/cms'),
    update: (d: unknown) => api.put('/admin/cms', d),
    uploadAsset: (key: string, file: File) => {
      const f = new FormData(); f.append('file', file); f.append('key', key)
      return api.upload('/admin/assets/upload', f)
    },
  },
  plans: {
    list: () => api.get('/admin/plans'),
    save: (d: unknown) => api.post('/admin/plans', d),
  },
  testimonials: {
    list: () => api.get('/admin/testimonials'),
    create: (d: unknown) => api.post('/admin/testimonials', d),
    update: (id: string, d: unknown) => api.put(`/admin/testimonials/${id}`, d),
    delete: (id: string) => api.delete(`/admin/testimonials/${id}`),
  },
  policies: {
    update: (type: string, d: unknown) => api.put(`/admin/policies/${type}`, d),
  },
  taxLaws: {
    upload: (formData: FormData) => api.upload('/admin/tax-laws/upload', formData),
  },
  auditLogs: (p?: unknown) => api.get('/admin/audit-logs', { params: p } as AxiosRequestConfig),
  verifyChain: () => api.get('/admin/audit-logs/verify-chain'),
  refunds: {
    list: () => api.get('/admin/refunds'),
    approve: (id: string, d: unknown) => api.post(`/admin/refunds/${id}/approve`, d),
  },
}

export const taxRatesApi = {
  get: () => api.get<TaxRatesConfig>('/tax-rates/'),
  update: (data: TaxRatesConfig) => api.put('/tax-rates/', data),
  reset: () => api.post('/tax-rates/reset'),
}

export interface VATRate { name: string; rate: number; description: string; active: boolean }
export interface TaxBand { band: number; min: number; max: number | null; rate: number; description: string }
export interface WHTRate { type: string; rate: number; description: string }
export interface SSNITRate { type: string; rate: number; description: string }
export interface CITRate { sector: string; rate: number; description: string }
export interface TaxRatesConfig {
  vat_rates: VATRate[]
  income_tax_bands: TaxBand[]
  wht_rates: WHTRate[]
  ssnit_rates: SSNITRate[]
  cit_rates: CITRate[]
  effective_date: string
  last_updated: string
  notes: string
}
