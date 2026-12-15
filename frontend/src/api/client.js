import axios from 'axios'

const rawBaseUrl = (import.meta.env.VITE_API_URL || 'https://groupsync-7nif.onrender.com/api')
  .trim()
  .replace(/\/+$/, '')

const api = axios.create({
  baseURL: rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`,
  // Render's free service can take over 30 seconds to wake from sleep.
  // Keep the request alive long enough for the first auth request to finish.
  timeout: 90000,
})

// "Keep me logged in" stores the token in localStorage; otherwise it dies with the tab
export const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token')
export const setToken = (token, remember) => {
  clearToken()
  ;(remember ? localStorage : sessionStorage).setItem('token', token)
}
export const clearToken = () => {
  localStorage.removeItem('token')
  sessionStorage.removeItem('token')
}

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// An expired or invalid token ends the session: clear it and let the app send you to the login page
api.interceptors.response.use(
  (r) => r,
  (err) => {
    const url = err.config?.url || ''
    if (err.response?.status === 401 && getToken() && !url.startsWith('/auth/login') && !url.startsWith('/auth/register') && !url.startsWith('/auth/google')) {
      clearToken()
      sessionStorage.setItem('gs-expired', '1')
      window.dispatchEvent(new Event('gs-session-expired'))
    }
    return Promise.reject(err)
  },
)

export default api
