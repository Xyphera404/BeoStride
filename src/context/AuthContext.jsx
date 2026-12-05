import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, setCsrfToken } from '../services/api.js'

const AuthContext = createContext(null)

export const homeFor = (role) => ({ admin: '/admin', runner: '/runner/live', volunteer: '/volunteer/live' })[role] || '/'

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, runner: null, volunteer: null })

  const apply = useCallback((data) => {
    setCsrfToken(data.csrf_token || null)
    setState({ loading: false, user: data.user, runner: data.runner, volunteer: data.volunteer })
  }, [])

  const refresh = useCallback(async () => {
    try {
      apply(await api.session())
    } catch {
      setState((s) => ({ ...s, loading: false }))
    }
  }, [apply])

  useEffect(() => {
    refresh()
  }, [refresh])

  const value = useMemo(
    () => ({
      ...state,
      refresh,
      login: async (credentials) => {
        const data = await api.login(credentials)
        apply(data)
        return data.user
      },
      register: async (payload) => {
        const data = await api.register(payload)
        apply(data)
        return data.user
      },
      logout: async () => {
        try {
          await api.logout()
        } finally {
          apply({ user: null, runner: null, volunteer: null })
        }
      }
    }),
    [state, apply, refresh]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
