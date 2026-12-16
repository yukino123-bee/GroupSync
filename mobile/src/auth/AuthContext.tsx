import React, { createContext, useContext, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import api, { clearToken, getToken, setOnSessionExpired, setToken } from '../api/client'

export interface User {
  id: number
  full_name: string
  email: string
  role: 'student' | 'teacher'
}

interface AuthContextValue {
  user: User | null
  setUser: React.Dispatch<React.SetStateAction<User | null>>
  loading: boolean
  login: (body: { email: string; password: string }, opts?: { expectRole?: 'student' | 'teacher' }) => Promise<User>
  register: (body: {
    full_name: string
    email: string
    password: string
    confirm_password: string
    role: 'student' | 'teacher'
  }) => Promise<User>
  googleLogin: (
    body: { credential: string; role: 'student' | 'teacher' },
    opts?: { expectRole?: 'student' | 'teacher' },
  ) => Promise<User>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setOnSessionExpired(() => setUser(null))
    ;(async () => {
      try {
        const token = await getToken()
        if (token) {
          const { data } = await api.get<User>('/auth/me')
          setUser(data)
        }
      } catch (err) {
        if (isAxiosError(err) && err.response?.status === 401) await clearToken()
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const authenticate = async (
    path: string,
    body: Record<string, unknown>,
    opts?: { expectRole?: 'student' | 'teacher' },
  ): Promise<User> => {
    const { data } = await api.post<{ access_token: string; user: User }>(path, body)
    if (opts?.expectRole && data.user.role !== opts.expectRole) {
      const detail = `This is a ${data.user.role} account. Choose "${data.user.role}" above.`
      throw Object.assign(new Error(detail), { response: { data: { detail } } })
    }
    await setToken(data.access_token)
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    await clearToken()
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
