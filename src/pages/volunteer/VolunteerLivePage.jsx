import { useCallback, useEffect, useMemo, useState } from 'react'
import EmergencyButton from '../../components/EmergencyButton.jsx'
import LiveMap, { MapLegend, toMarkers } from '../../components/LiveMap.jsx'
import TrackingPanel from '../../components/TrackingPanel.jsx'
import { Badge, useDocumentTitle } from '../../components/ui.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import useLivePositions from '../../hooks/useLivePositions.js'
import useTracker from '../../hooks/useTracker.js'
import { api } from '../../services/api.js'
import { EMERGENCY_STATUS, formatNumber, timeAgo } from '../../utils/format.js'

export default function VolunteerLivePage() {
  useDocumentTitle('Mapa volontera')
  const { user, volunteer } = useAuth()
  const { route } = useRace()
  const tracker = useTracker()
  const { positions, status, events, dismissEvent } = useLivePositions()
  const [alerts, setAlerts] = useState([])
  const [emergencies, setEmergencies] = useState([])
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    try {
      const [a, e] = await Promise.all([api.geofenceAlerts('active'), api.emergencies({ status: 'active' })])
      setAlerts(a)
      setEmergencies(e)
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    reload()
    const timer = setInterval(reload, 10000)
    return () => clearInterval(timer)
  }, [reload])

  useEffect(() => {
    if (events.length) reload()
  }, [events.length, reload])

  const act = async (fn) => {
    try {
      await fn()
      await reload()
    } catch (e) {
      setError(e.message)
    }
  }

  const self = tracker.fix ? { lat: tracker.fix.lat, lng: tracker.fix.lng, accuracy: tracker.fix.accuracy } : null
  const markers = useMemo(() => {
    const base = toMarkers(positions)
    const em = emergencies.filter((e) => e.latitude != null).map((e) => ({
      id: `em-${e.id}`, type: 'emergency', lat: e.latitude, lng: e.longitude, title: `Hitno: ${e.type}`,
      lines: [e.reporter_name, e.note, EMERGENCY_STATUS[e.status]].filter(Boolean)
    }))
    return [...base, ...em]
  }, [positions, emergencies])

  const popups = events.filter((e) => e.type === 'emergency' && e.event === 'created' || e.type === 'geofence' && e.event === 'left_route').slice(0, 3)

  return (
    <div className="live-layout">
      <aside className="live-side" aria-label="Kontrolna tabla volontera">
        <h1 style={{ fontSize: '2.4rem' }}>Deonica</h1>
        <p className="muted">{volunteer?.section_name ? `${volunteer.section_name} (${formatNumber(volunteer.start_km)}–${formatNumber(volunteer.end_km)} km)` : 'Još vam nije dodeljena deonica.'}</p>
        {error && <p className="notice notice-error" role="alert">{error}</p>}

        <div className="panel-title">Hitni pozivi ({emergencies.length})</div>
        {emergencies.length === 0 && <p className="muted small">Nema aktivnih hitnih poziva.</p>}
        {emergencies.map((e) => (
          <div key={e.id} className="alert-box emerg">
            <div className="row between"><strong>{e.type}</strong><Badge>{EMERGENCY_STATUS[e.status]}</Badge></div>
            <div>{e.reporter_name}{e.bib_number ? ` (#${e.bib_number})` : ''} · {timeAgo(e.created_at)}</div>
            {e.note && <div>{e.note}</div>}
            {e.latitude == null && <div className="small">Lokacija nije poslata.</div>}
            {e.assigned_name && <div className="small">Preuzeo: {e.assigned_name}</div>}
            <div className="row" style={{ marginTop: 8 }}>
              {e.status === 'sent' && <button className="btn btn-sm" onClick={() => act(() => api.updateEmergency({ id: e.id, status: 'claimed' }))}>Preuzmi</button>}
              {(e.status === 'claimed' && e.assigned_to === user.id) && <button className="btn btn-sm" onClick={() => act(() => api.updateEmergency({ id: e.id, status: 'closed' }))}>Zatvori</button>}
            </div>
          </div>
        ))}

        <div className="panel-title">Izlazak sa rute ({alerts.length})</div>
        {alerts.length === 0 && <p className="muted small">Svi trkači su na ruti.</p>}
        {alerts.map((a) => (
          <div key={a.id} className="alert-box off">
            <strong>{a.name}{a.bib_number ? ` (#${a.bib_number})` : ''}</strong>
            <div className="small">{Math.round(a.distance_m)} m od rute · {timeAgo(a.started_at)}</div>
            {a.status === 'open' ? <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => act(() => api.ackAlert(a.id))}>Preuzimam</button> : <Badge kind="ok">Preuzeto{a.acknowledged_by_name ? `: ${a.acknowledged_by_name}` : ''}</Badge>}
          </div>
        ))}

        <div className="panel-title">Moja lokacija</div>
        <TrackingPanel tracker={tracker} socketStatus={status} />
        <MapLegend items={[['self', 'Vi'], ['runner', 'Trkač'], ['off', 'Van rute'], ['volunteer', 'Volonter'], ['emergency', 'Hitan poziv']]} />
      </aside>
      <div className="live-map">
        <LiveMap route={route} markers={markers} self={self} sections highlightSection={volunteer?.section_id} label="Mapa volontera" />
      </div>
      <div className="toast-stack" aria-live="assertive">
        {popups.map((e) => (
          <div key={e.uid} className={`alert-box ${e.type === 'emergency' ? 'emerg' : 'off'}`} role="alert">
            <div className="row between">
              <strong>{e.type === 'emergency' ? `Novi hitan poziv: ${e.kind}` : `${e.name || 'Trkač'} je izašao sa rute`}</strong>
              <button className="btn-link" style={{ color: 'inherit' }} onClick={() => dismissEvent(e.uid)}>Zatvori</button>
            </div>
          </div>
        ))}
      </div>
      <EmergencyButton position={self} />
    </div>
  )
}
