import { useEffect, useMemo, useState } from 'react'
import LiveMap, { MapLegend, toMarkers } from '../../components/LiveMap.jsx'
import { useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import useLivePositions from '../../hooks/useLivePositions.js'
import { gpsApi } from '../../services/gpsApi.js'
import { formatNumber, formatPace } from '../../utils/format.js'

export const CONNECTION = { open: ['ok', 'Povezano uživo'], connecting: ['warn', 'Povezivanje…'], reconnecting: ['warn', 'Veza prekinuta, povezujem ponovo…'] }

export default function LivePage() {
  useDocumentTitle('Uživo')
  const { route } = useRace()
  const { positions, status, error } = useLivePositions()
  const [summary, setSummary] = useState(null)
  const markers = useMemo(() => toMarkers(positions), [positions])
  const [dot, label] = CONNECTION[status] || CONNECTION.connecting

  useEffect(() => {
    let alive = true
    const load = () => gpsApi.summary().then((s) => alive && setSummary(s)).catch(() => {})
    load()
    const timer = setInterval(load, 15000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  const runners = positions.filter((p) => p.role === 'runner').length
  const volunteers = positions.filter((p) => p.role === 'volunteer').length

  return (
    <div className="live-layout">
      <aside className="live-side" aria-label="Pregled uživo">
        <h1 style={{ fontSize: '2.6rem' }}>Uživo</h1>
        <div className="status-line"><span className={`dot ${dot}`} />{label}</div>
        {error && <p className="muted small">GPS servis trenutno nije dostupan. Prikaz će se obnoviti čim se veza vrati.</p>}
        <div className="panel-title">Na mapi</div>
        <div className="metric-grid">
          <div className="metric"><strong>{runners}</strong><span>Trkača</span></div>
          <div className="metric"><strong>{volunteers}</strong><span>Volontera</span></div>
          <div className="metric"><strong>{summary?.avg_pace_s_per_km ? formatPace(summary.avg_pace_s_per_km) : '–'}</strong><span>Prosečan tempo</span></div>
          <div className="metric"><strong>{summary?.avg_speed_kmh ? formatNumber(summary.avg_speed_kmh) : '–'}</strong><span>Prosek km/h</span></div>
        </div>
        <div className="panel-title">Legenda</div>
        <MapLegend items={[['runner', 'Trkač (startni broj)'], ['off', 'Trkač van rute'], ['volunteer', 'Volonter']]} />
        <p className="muted small" style={{ marginTop: 20 }}>Javna mapa prikazuje samo startne brojeve i deonice. Lični podaci trkača nisu vidljivi gostima.</p>
        {runners + volunteers === 0 && <p className="muted" style={{ marginTop: 16 }}>Trenutno nema aktivnih pozicija. Praćenje počinje kada učesnici uključe GPS na dan trke.</p>}
      </aside>
      <div className="live-map">
        <LiveMap route={route} markers={markers} label="Mapa trkača i volontera uživo" />
      </div>
    </div>
  )
}
