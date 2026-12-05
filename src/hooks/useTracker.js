import { useCallback, useEffect, useRef, useState } from 'react'
import { gpsApi } from '../services/gpsApi.js'

const SEND_INTERVAL_MS = 3000
const MAX_ACCURACY = 100

export default function useTracker() {
  const [permission, setPermission] = useState('unknown')
  const [tracking, setTracking] = useState(false)
  const [fix, setFix] = useState(null)
  const [error, setError] = useState(null)
  const [uplink, setUplink] = useState({ ok: null, sent: 0, offRoute: false, distance: null, routeKm: null, message: null })
  const watchId = useRef(null)
  const lastSent = useRef(0)
  const inFlight = useRef(false)

  useEffect(() => {
    if (!navigator.permissions?.query) return undefined
    let status
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((result) => {
        status = result
        setPermission(result.state)
        result.onchange = () => setPermission(result.state)
      })
      .catch(() => {})
    return () => {
      if (status) status.onchange = null
    }
  }, [])

  const send = useCallback(async (position) => {
    if (inFlight.current) return
    inFlight.current = true
    try {
      const { coords } = position
      const result = await gpsApi.sendPosition({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        altitude: coords.altitude ?? undefined,
        speed: coords.speed != null && coords.speed >= 0 ? coords.speed : undefined,
        heading: coords.heading != null && !Number.isNaN(coords.heading) ? coords.heading : undefined,
        timestamp: position.timestamp
      })
      setUplink((u) => ({
        ok: true,
        sent: u.sent + 1,
        offRoute: result.off_route,
        distance: result.distance_from_route_m,
        routeKm: result.route_km,
        message: null
      }))
    } catch (e) {
      setUplink((u) => ({ ...u, ok: false, message: e.status === 0 ? 'Nema veze sa serverom, pokušavam ponovo.' : e.message }))
    } finally {
      inFlight.current = false
    }
  }, [])

  const stop = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
    watchId.current = null
    setTracking(false)
  }, [])

  const start = useCallback(() => {
    setError(null)
    if (!('geolocation' in navigator)) {
      setPermission('unavailable')
      setError('Vaš uređaj ili pregledač ne podržava GPS lokaciju.')
      return
    }
    if (!window.isSecureContext) {
      setPermission('unavailable')
      setError('Praćenje lokacije zahteva HTTPS vezu.')
      return
    }
    if (watchId.current !== null) return
    setTracking(true)
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        setPermission('granted')
        const { latitude, longitude, accuracy, speed, heading } = position.coords
        const usable = accuracy <= MAX_ACCURACY
        setFix({ lat: latitude, lng: longitude, accuracy, speed, heading, timestamp: position.timestamp, usable })
        setError(usable ? null : `GPS signal je slab (±${Math.round(accuracy)} m). Pozicija se ne šalje dok se ne popravi.`)
        if (usable && Date.now() - lastSent.current >= SEND_INTERVAL_MS) {
          lastSent.current = Date.now()
          send(position)
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setPermission('denied')
          setError('Pristup lokaciji je odbijen. Dozvolite ga u podešavanjima pregledača.')
          stop()
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setError('GPS signal trenutno nije dostupan.')
        } else {
          setError('Određivanje lokacije traje predugo. Pokušavam ponovo.')
        }
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
    )
  }, [send, stop])

  useEffect(
    () => () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current)
    },
    []
  )

  return { permission, tracking, fix, error, uplink, start, stop }
}
