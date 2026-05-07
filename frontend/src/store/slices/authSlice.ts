import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { authApi, userApi } from '../../services/api'

interface User {
  id: string
  email: string
  full_name: string
  role: string
  business_id: string | null
  business_name: string | null
  avatar_url: string | null
  is_email_verified: boolean
  plan: string  // free | freelancer | pro | enterprise
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
}

const storedUser = localStorage.getItem('ts_user')
const storedToken = localStorage.getItem('ts_access_token')

const initialState: AuthState = {
  user: storedUser ? JSON.parse(storedUser) : null,
  isAuthenticated: !!storedToken,
  isLoading: false,
  error: null,
}

// Thunks
export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const data = await authApi.login(email, password) as { access_token: string; refresh_token: string; user: User }
      localStorage.setItem('ts_access_token', data.access_token)
      localStorage.setItem('ts_refresh_token', data.refresh_token)
      localStorage.setItem('ts_user', JSON.stringify(data.user))
      return data.user
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { detail?: string } } }
      const detail = error.response?.data?.detail
      if (Array.isArray(detail)) {
        return rejectWithValue(detail.map((e: {msg:string}) => e.msg).join(', '))
      }
      return rejectWithValue(detail || `Login failed (${error.response?.status || 'network error'})`)
    }
  }
)

export const registerUser = createAsyncThunk(
  'auth/register',
  async (data: unknown, { rejectWithValue }) => {
    try {
      const res = await authApi.register(data) as { access_token: string; refresh_token: string; user: User }
      localStorage.setItem('ts_access_token', res.access_token)
      localStorage.setItem('ts_refresh_token', res.refresh_token)
      localStorage.setItem('ts_user', JSON.stringify(res.user))
      return res.user
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { detail?: string } } }
      const detail = error.response?.data?.detail
      if (Array.isArray(detail)) {
        return rejectWithValue(detail.map((e: {msg:string}) => e.msg).join(', '))
      }
      return rejectWithValue(detail || `Registration failed (${error.response?.status || 'network error'})`)
    }
  }
)

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  try { await authApi.logout() } catch {}
  localStorage.removeItem('ts_access_token')
  localStorage.removeItem('ts_refresh_token')
  localStorage.removeItem('ts_user')
})

export const initializeAuth = createAsyncThunk('auth/initialize', async (_, { dispatch }) => {
  const token = localStorage.getItem('ts_access_token')
  if (!token) return null
  try {
    const user = await userApi.me() as User
    localStorage.setItem('ts_user', JSON.stringify(user))
    return user
  } catch {
    localStorage.removeItem('ts_access_token')
    localStorage.removeItem('ts_refresh_token')
    localStorage.removeItem('ts_user')
    return null
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => { state.error = null },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload
      localStorage.setItem('ts_user', JSON.stringify(action.payload))
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => { state.isLoading = true; state.error = null })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload
        state.isAuthenticated = true
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
        state.isAuthenticated = false
      })
      .addCase(registerUser.pending, (state) => { state.isLoading = true; state.error = null })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoading = false
        state.user = action.payload
        state.isAuthenticated = true
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.payload as string
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null
        state.isAuthenticated = false
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        if (action.payload) {
          state.user = action.payload
          state.isAuthenticated = true
        } else {
          state.isAuthenticated = false
        }
      })
  },
})

export const { clearError, setUser } = authSlice.actions
export default authSlice.reducer
