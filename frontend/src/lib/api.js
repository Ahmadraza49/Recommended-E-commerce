import axios from 'axios'

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

const api = axios.create({ baseURL: API_BASE })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('apex_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Only treat 401 as "session lost" for requests that failed because of auth — not a wrong
    // password at login, which is also a 401 but must keep its own error message.
    if (err.response?.status === 401 && !err.config?.url?.startsWith('/auth/login')) {
      localStorage.removeItem('apex_token')
      localStorage.removeItem('apex_user')
      // tell the app state to sign out too, so the navbar, cart and offer don't keep a ghost session
      window.dispatchEvent(new Event('apex:unauthorized'))
    }
    return Promise.reject(err)
  }
)

export const getErrorMessage = (err) =>
  err.response?.data?.message || err.message || 'Something went wrong'

export default api
