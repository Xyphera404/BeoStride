import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import EmergencyButton from '../../components/EmergencyButton.jsx'
import LiveMap, { MapLegend, toMarkers } from '../../components/LiveMap.jsx'
import TrackingPanel from '../../components/TrackingPanel.jsx'
import { useDocumentTitle } from '../../components/ui.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import useLivePositions from '../../hooks/useLivePositions.js'
import useTracker from '../../hooks/useTracker.js'
import { gpsApi } from '../../services/gpsApi.js'
import { formatDuration, formatNumber, formatPace, haversine } from '../../utils/format.js'

export default function RunnerLivePage() {
  useDocumentTitle('Trka uživo')
  const { runner } = useAuth()
  const { route } = useRace()
  const tracker = useTracker()
  const { positions, status } = useLivePositions()
  const [hideRunners, setHideRunners] = useState(false)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    let alive = true
    const load = () => gpsApi.myStats().then((s) => alive && setStats(s)).catch(() => {})
    load()
    const timer = setInterval(load, 5000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  const serverSelf = positions.find((p) => p.is_self)
  const self = tracker.fix ? { lat: tracker.fix.lat, lng: tracker.fix.lng, accuracy: tracker.fix.accuracy } : serverSelf ? { lat: serverSelf.lat, lng: serverSelf.lng, accuracy: serverSelf.accuracy } : null
  const markers = useMemo(() => toMarkers(positions, { hideRunners }), [positions, hideRunners])
  const volunteers = useMemo(() => {
    if (!self) return []
    return positions
      .filter((p) => p.role === 'volunteer')
      .map((p) => ({ ...p, distance: haversine([self.lat, self.lng], [p.lat, p.lng]) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 4)
  }, [positions, self])
  const offRoute = tracker.uplink.offRoute || serverSelf?.off_route

  return (
    <div className="live-layout">
      <aside className="live-side" aria-label="Moja trka">
        <h1 style={{ fontSize: '2.4rem' }}>Moja trka</h1>
        <p className="muted">{runner ? `Startni broj ${runner.bib_number ?? '–'} · ${runner.category_name ?? ''}` : ''}</p>
        {offRoute && <div className="alert-box off" role="alert"><strong>Van rute</strong><br />Udaljeni ste {Math.round(tracker.uplink.distance ?? serverSelf?.distance_from_route_m ?? 0)} m od zvanične staze. Vratite se na označenu rutu.</div>}
        <TrackingPanel tracker={tracker} socketStatus={status} />
        <div className="panel-title">Moji podaci</div>
        <div className="metric-grid">
          <div className="metric"><strong>{formatNumber(tracker.fix?.speed != null ? tracker.fix.speed * 3.6 : stats?.current_speed_kmh)}</strong><span>Brzina km/h</span></div>
          <div className="metric"><strong>{formatPace(stats?.avg_pace_s_per_km)}</strong><span>Prosečan tempo</span></div>
          <div className="metric"><strong>{formatNumber((stats?.total_distance_m ?? 0) / 1000, 2)}</strong><span>Pređeno km</span></div>
          <div className="metric"><strong>{formatNumber(stats?.route_km)}</strong><span>Na ruti km</span></div>
          <div className="metric"><strong>{formatNumber(stats?.remaining_km)}</strong><span>Do cilja km</span></div>
          <div className="metric"><strong>{formatDuration(stats?.eta_s)}</strong><span>Procena do cilja</span></div>
        </div>
        <p className="muted small">Procena se prikazuje kada je prikupljeno dovoljno GPS podataka.</p>
        <div className="panel-title">Prikaz</div>
        <label className="choice"><input type="checkbox" checked={hideRunners} onChange={(e) => setHideRunners(e.target.checked)} />Sakrij ostale trkače</label>
        <MapLegend items={[['self', 'Vi'], ['runner', 'Trkač'], ['off', 'Van rute'], ['volunteer', 'Volonter']]} />
        <div className="panel-title">Najbliži volonteri</div>
        {volunteers.length ? (
          <ul className="list-plain">
            {volunteers.map((v) => <li key={v.key}><span>{v.name || 'Volonter'}<br /><span className="muted small">{v.section || ''}</span></span><strong>{v.distance < 1000 ? `${Math.round(v.distance)} m` : `${formatNumber(v.distance / 1000)} km`}</strong></li>)}
          </ul>
        ) : <p className="muted small">{self ? 'Nema volontera u blizini.' : 'Uključite praćenje da vidite najbliže volontere.'}</p>}
        <p style={{ marginTop: 20 }}><Link to="/runner/stats">Detaljna statistika →</Link></p>
      </aside>
      <div className="live-map">
        <LiveMap route={route} markers={markers} self={self} label="Mapa trke uživo" />
      </div>
      <EmergencyButton position={self} />
    </div>
  )
}
