import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../services/api.js'

const RaceContext = createContext(null)

export function RaceProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: null, data: null, routes: [] })

  const load = useCallback(async () => {
    try {
      const [data, routes] = await Promise.all([api.raceInfo(), api.routes()])
      setState({ loading: false, error: null, data, routes })
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: error.message }))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const value = useMemo(() => {
    const data = state.data
    return {
      loading: state.loading,
      error: state.error,
      reload: load,
      info: data?.info || {},
      categories: data?.categories || [],
      schedule: data?.schedule || [],
      results: data?.results || [],
      stats: data?.stats || null,
      sponsors: data?.sponsors || [],
      counts: data?.counts || { runners: 0, volunteers: 0 },
      routes: state.routes,
      route: state.routes.find((r) => r.is_primary) || state.routes[0] || null,
      isDemo: data?.info?.demo_data === '1'
    }
  }, [state, load])

  return <RaceContext.Provider value={value}>{children}</RaceContext.Provider>
}

export const useRace = () => useContext(RaceContext)
