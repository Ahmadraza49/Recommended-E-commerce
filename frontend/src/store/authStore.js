import { create } from 'zustand'
import api from '../lib/api'

const savedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem('apex_user') || 'null')
  } catch {
    return null
  }
})()

export const useAuthStore = create((set, get) => ({
  user: savedUser,
  token: localStorage.getItem('apex_token') || null,
  loading: false,
  error: null,

  isAuthenticated: () => !!get().token,

  register: async (payload) => {
    set({ loading: true, error: null })
    try {
      const { data } = await api.post('/auth/register', payload)
      set({ loading: false })
      // no token yet: the account is created but must be verified with the emailed code first
      return { success: true, needsVerification: true, email: data.data.email, emailSent: data.data.emailSent }
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed'
      set({ error: message, loading: false })
      return { success: false, message }
    }
  },

  login: async (payload) => {
    set({ loading: true, error: null })
    try {
      const { data } = await api.post('/auth/login', payload)
      localStorage.setItem('apex_token', data.data.token)
      localStorage.setItem('apex_user', JSON.stringify(data.data))
      set({ user: data.data, token: data.data.token, loading: false })
      return { success: true, user: data.data }
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed'
      set({ error: message, loading: false })
      // password was right but the email was never verified
      if (err.response?.data?.needsVerification) {
        return { success: false, message, needsVerification: true, email: err.response.data.email, emailSent: err.response.data.emailSent }
      }
      return { success: false, message }
    }
  },

  // enter the emailed code: activates the account and signs the user in
  verifyEmail: async (email, otp) => {
    try {
      const { data } = await api.post('/auth/verify-otp', { email, otp })
      localStorage.setItem('apex_token', data.data.token)
      localStorage.setItem('apex_user', JSON.stringify(data.data))
      set({ user: data.data, token: data.data.token })
      return { success: true, user: data.data }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Could not verify the code' }
    }
  },

  loginWithGoogle: async (credential) => {
    set({ loading: true, error: null })
    try {
      const { data } = await api.post('/auth/google', { credential })
      localStorage.setItem('apex_token', data.data.token)
      localStorage.setItem('apex_user', JSON.stringify(data.data))
      set({ user: data.data, token: data.data.token, loading: false })
      return { success: true, user: data.data }
    } catch (err) {
      const message = err.response?.data?.message || 'Google sign-in failed'
      set({ error: message, loading: false })
      return { success: false, message }
    }
  },

  logout: () => {
    localStorage.removeItem('apex_token')
    localStorage.removeItem('apex_user')
    set({ user: null, token: null })
  },

  // merge changed fields into the signed-in user (state + localStorage) so the navbar updates at once
  updateUser: (patch) => {
    const merged = { ...get().user, ...patch }
    localStorage.setItem('apex_user', JSON.stringify(merged))
    set({ user: merged })
  },

  refreshMe: async () => {
    try {
      const { data } = await api.get('/auth/me')
      const merged = { ...get().user, ...data.data }
      localStorage.setItem('apex_user', JSON.stringify(merged))
      set({ user: merged })
    } catch {
      // token invalid — interceptor already cleared storage
      set({ user: null, token: null })
    }
  },
}))

// Keep the in-memory session in step with what really happened:
//  - a request came back 401 (token expired / removed) -> sign out here too
//  - the session changed in another browser tab -> follow it
if (typeof window !== 'undefined') {
  window.addEventListener('apex:unauthorized', () => {
    useAuthStore.setState({ user: null, token: null })
  })
  window.addEventListener('storage', (e) => {
    if (e.key !== 'apex_token') return
    let user = null
    try {
      user = e.newValue ? JSON.parse(localStorage.getItem('apex_user') || 'null') : null
    } catch { /* ignore a half-written value */ }
    useAuthStore.setState({ token: e.newValue || null, user })
  })
}
