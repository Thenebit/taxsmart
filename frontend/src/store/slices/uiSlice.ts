import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface UIState { sidebarOpen: boolean; darkMode: boolean; activeModal: string | null }

const initialState: UIState = {
  sidebarOpen: true,
  darkMode: localStorage.getItem('ts_dark') === 'true',
  activeModal: null,
}

if (initialState.darkMode) document.documentElement.classList.add('dark')

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => { state.sidebarOpen = !state.sidebarOpen },
    toggleDarkMode: (state) => {
      state.darkMode = !state.darkMode
      localStorage.setItem('ts_dark', String(state.darkMode))
      if (state.darkMode) document.documentElement.classList.add('dark')
      else document.documentElement.classList.remove('dark')
    },
    openModal: (state, action: PayloadAction<string>) => { state.activeModal = action.payload },
    closeModal: (state) => { state.activeModal = null },
  },
})

export const { toggleSidebar, toggleDarkMode, openModal, closeModal } = uiSlice.actions
export default uiSlice.reducer
