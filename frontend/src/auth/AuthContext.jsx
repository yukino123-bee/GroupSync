import { createContext, useContext, useEffect, useState } from 'react'
import api, { clearToken, getToken, setToken } from '../api/client'

const AuthContext = createContext(null)

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!getToken())

  useEffect(() => {
    const end = () => setUser(null)
    window.addEventListener('gs-session-expired', end)
    return () => window.removeEventListener('gs-session-expired', end)
  }, [])

  useEffect(() => {
    if (!getToken()) return
    api
      .get('/auth/me')
      .then((r) => setUser(r.data))
      .catch((err) => {
        if (err.response?.status === 401) clearToken()
      })
      .finally(() => setLoading(false))
  }, [])

  const authenticate = async (path, body, { remember = true, expectRole } = {}) => {
    const { data } = await api.post(path, body)
    if (expectRole && data.user.role !== expectRole) {  // wrong tab picked on the login form
      const detail = `This is a ${data.user.role} account. Choose "${data.user.role}" above.`
      throw Object.assign(new Error(detail), { response: { data: { detail } } })
    }
    setToken(data.access_token, remember)
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login: (b, opts) => authenticate('/auth/login', b, opts),
        register: (b) => authenticate('/auth/register', b),
        googleLogin: (b, opts) => authenticate('/auth/google', b, opts),
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
