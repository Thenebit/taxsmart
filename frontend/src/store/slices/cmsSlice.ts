import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { cmsApi } from '../../services/api'

interface CMSState {
  content: Record<string, { value: string; type: string; metadata: unknown }>
  plans: unknown[]
  testimonials: unknown[]
  assets: Record<string, { url: string; type: string }>
  isLoading: boolean
  loaded: boolean
}

const initialState: CMSState = {
  content: {},
  plans: [],
  testimonials: [],
  assets: {},
  isLoading: false,
  loaded: false,
}

export const loadCMSContent = createAsyncThunk('cms/load', async () => {
  const [content, plans, testimonials, assets] = await Promise.all([
    cmsApi.getAll().catch(() => ({})),
    cmsApi.getPlans().catch(() => []),
    cmsApi.getTestimonials().catch(() => []),
    cmsApi.getAssets().catch(() => ({})),
  ])
  return { content, plans, testimonials, assets }
})

const cmsSlice = createSlice({
  name: 'cms',
  initialState,
  reducers: {
    updateContent: (state, action) => {
      const { key, value } = action.payload
      if (state.content[key]) state.content[key].value = value
      else state.content[key] = { value, type: 'text', metadata: {} }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadCMSContent.pending, (state) => { state.isLoading = true })
      .addCase(loadCMSContent.fulfilled, (state, action) => {
        state.isLoading = false
        state.loaded = true
        state.content = action.payload.content as Record<string, { value: string; type: string; metadata: unknown }>
        state.plans = action.payload.plans as unknown[]
        state.testimonials = action.payload.testimonials as unknown[]
        state.assets = action.payload.assets as Record<string, { url: string; type: string }>
      })
      .addCase(loadCMSContent.rejected, (state) => { state.isLoading = false })
  },
})

export const { updateContent } = cmsSlice.actions
export default cmsSlice.reducer

// Selector helpers
export const getCMSValue = (content: CMSState['content'], key: string, fallback = '') =>
  content[key]?.value || fallback
