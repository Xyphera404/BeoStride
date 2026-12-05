import { useEffect, useRef, useState } from 'react'
import { LiveSocket, gpsApi } from '../services/gpsApi.js'

const STALE_MS = 5 * 60 * 1000

export default function useLivePositions({ enabled = true } = {}) {
  const [positions, setPositions] = useState({})
  const [status, setStatus] = useState('connecting')
  const [events, setEvents] = useState([])
  const [error, setError] = useState(null)
  const lastSeen = useRef({})

  useEffect(() => {
    if (!enabled) return undefined
    let alive = true

    const sync = async () => {
      try {
        const data = await gpsApi.latest()
        if (!alive) return
        const next = {}
        data.positions.forEach((p) => {
          next[p.key] = p
          lastSeen.current[p.key] = Date.now()
        })
        setPositions(next)
        setError(null)
      } catch (e) {
        if (alive) setError(e.message)
      }
    }
    sync()
    const poll = setInterval(sync, 20000)
    const sweep = setInterval(() => {
      const cutoff = Date.now() - STALE_MS
      setPositions((current) => {
        const entries = Object.entries(current).filter(([key]) => (lastSeen.current[key] || 0) > cutoff)
        return entries.length === Object.keys(current).length ? current : Object.fromEntries(entries)
      })
    }, 15000)

    const socket = new LiveSocket({
      onStatus: (s) => alive && setStatus(s),
      onMessage: (message) => {
        if (!alive) return
        if (message.type === 'position') {
          lastSeen.current[message.data.key] = Date.now()
          setPositions((current) => ({ ...current, [message.data.key]: message.data }))
        } else if (message.type === 'geofence' || message.type === 'emergency') {
          setEvents((list) => [{ ...message, receivedAt: Date.now(), uid: `${message.type}-${Date.now()}-${Math.random()}` }, ...list].slice(0, 30))
        }
      }
    })

    return () => {
      alive = false
      clearInterval(poll)
      clearInterval(sweep)
      socket.close()
    }
  }, [enabled])

  return { positions: Object.values(positions), status, events, error, dismissEvent: (uid) => setEvents((l) => l.filter((e) => e.uid !== uid)) }
}
