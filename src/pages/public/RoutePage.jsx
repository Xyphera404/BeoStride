import { useState } from 'react'
import LiveMap from '../../components/LiveMap.jsx'
import { Empty, Loading, Notice, useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { formatNumber } from '../../utils/format.js'

export default function RoutePage() {
  useDocumentTitle('Ruta')
  const { routes, route, loading, info } = useRace()
  const [selectedId, setSelectedId] = useState(null)
  const [highlight, setHighlight] = useState(null)
  const current = routes.find((r) => r.id === selectedId) || route

  return (
    <>
      <div className="page-head"><div className="container"><h1>Ruta</h1><p>Zvanična staza maratona podeljena na deonice sa volonterima.</p></div></div>
      <section className="section-tight">
        <div className="container">
          {loading ? <Loading /> : !current ? <Empty title="Ruta još nije objavljena" /> : (
            <>
              {current.is_demo && <Notice kind="warn">Prikazana staza je demonstraciona i služi za prikaz funkcionalnosti. Zvanična ruta se unosi u administratorskom panelu.</Notice>}
              {routes.length > 1 && (
                <div className="row" style={{ marginBottom: 16 }}>
                  {routes.map((r) => <button key={r.id} className={`btn btn-sm ${r.id === current.id ? '' : 'btn-outline'}`} onClick={() => setSelectedId(r.id)}>{r.name}</button>)}
                </div>
              )}
              <div style={{ height: 'min(70vh, 640px)' }}>
                <LiveMap route={current} sections highlightSection={highlight} height="100%" />
              </div>
              <div className="stat-strip" style={{ marginTop: 32, color: 'var(--ink)' }}>
                <div><strong style={{ color: 'var(--blue-600)' }}>{formatNumber(current.distance_km)}</strong><span style={{ color: 'var(--ink-muted)' }}>km dužina rute</span></div>
                <div><strong style={{ color: 'var(--blue-600)' }}>{current.sections.length}</strong><span style={{ color: 'var(--ink-muted)' }}>deonica</span></div>
                <div><strong style={{ color: 'var(--blue-600)', fontSize: '2rem' }}>{info.start_place || '–'}</strong><span style={{ color: 'var(--ink-muted)' }}>start i cilj</span></div>
              </div>
              <h2 style={{ marginTop: 56 }}>Deonice</h2>
              {current.sections.length === 0 ? <Empty title="Deonice nisu definisane" /> : (
                <ol className="timeline">
                  {current.sections.map((s) => (
                    <li key={s.id} onMouseEnter={() => setHighlight(s.id)} onMouseLeave={() => setHighlight(null)}>
                      <time>{formatNumber(s.start_km)}</time>
                      <div><strong>{s.name}</strong><span className="muted small">od {formatNumber(s.start_km)} do {formatNumber(s.end_km)} km</span></div>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </div>
      </section>
    </>
  )
}
