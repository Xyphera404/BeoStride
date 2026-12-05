import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorState, Loading, useDocumentTitle } from '../../components/ui.jsx'
import { api } from '../../services/api.js'
import { gpsApi } from '../../services/gpsApi.js'
import { formatNumber, formatPace } from '../../utils/format.js'

export default function RunnerStatsPage() {
  useDocumentTitle('Moja statistika')
  const [state, setState] = useState({ loading: true, error: null, stats: null, live: null, summary: null })

  useEffect(() => {
    Promise.allSettled([api.runnerStats(), gpsApi.myStats(), gpsApi.summary()]).then(([s, l, g]) => {
      if (s.status === 'rejected') return setState({ loading: false, error: s.reason.message, stats: null, live: null, summary: null })
      setState({ loading: false, error: null, stats: s.value, live: l.value || null, summary: g.value || null })
    })
  }, [])

  if (state.loading) return <Loading />
  if (state.error) return <ErrorState message={state.error} />
  const { stats, live, summary } = state
  const mine = stats.my_pace_sec
  const all = stats.all_avg_pace_sec
  const diff = mine && all ? all - mine : null
  const max = Math.max(mine || 0, all || 0, 1)

  return (
    <>
      <div className="page-head"><div className="container"><h1>Moja statistika</h1><p>Startni broj {stats.bib_number ?? '–'}</p></div></div>
      <section className="section">
        <div className="container">
          <h2>Tempo u poređenju sa ostalima</h2>
          {mine ? (
            <div className="surface" style={{ maxWidth: 760 }}>
              {[['Moj tempo', mine, 'var(--blue-600)'], ['Prosek svih trkača', all, '#9aa6bd']].map(([label, value, color]) => (
                <div key={label} style={{ marginBottom: 18 }}>
                  <div className="row between"><strong>{label}</strong><span className="num">{formatPace(value)} min/km</span></div>
                  <div className="bar" style={{ background: 'var(--mist)' }}><i style={{ width: `${(value / max) * 100}%`, background: color }} /></div>
                </div>
              ))}
              <p className="lead" style={{ marginBottom: 0 }}>
                {diff > 0 ? `Brži ste od proseka za ${Math.round(diff)} s po kilometru.` : diff < 0 ? `Sporiji ste od proseka za ${Math.abs(Math.round(diff))} s po kilometru.` : 'Vaš tempo je jednak proseku.'}
                {stats.rank ? ` Rang među ${stats.compared_runners} trkača: ${stats.rank}.` : ''}
              </p>
            </div>
          ) : <p className="muted">Još nemamo vaš tempo. Statistika se pojavljuje nakon trke ili treninga.</p>}

          <h2 style={{ marginTop: 56 }}>Tekuća sesija</h2>
          {live && live.points > 1 ? (
            <div className="metric-grid" style={{ maxWidth: 760 }}>
              <div className="metric"><strong>{formatNumber(live.total_distance_m / 1000, 2)}</strong><span>Pređeno km</span></div>
              <div className="metric"><strong>{formatPace(live.avg_pace_s_per_km)}</strong><span>Prosečan tempo</span></div>
              <div className="metric"><strong>{formatNumber(live.avg_speed_kmh)}</strong><span>Prosečna brzina km/h</span></div>
              <div className="metric"><strong>{summary?.avg_pace_s_per_km ? formatPace(summary.avg_pace_s_per_km) : '–'}</strong><span>Trenutni prosek svih</span></div>
            </div>
          ) : <p className="muted">Nema podataka iz tekuće sesije. Uključite praćenje na stranici trke.</p>}
          <p style={{ marginTop: 32 }}><Link className="btn" to="/runner/live">Na mapu</Link></p>
        </div>
      </section>
    </>
  )
}
