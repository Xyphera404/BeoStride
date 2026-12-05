import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorState, Loading } from '../../components/ui.jsx'
import { api } from '../../services/api.js'

export default function OverviewPage() {
  const [state, setState] = useState({ loading: true, error: null, stats: null })
  useEffect(() => {
    api.admin.stats().then((stats) => setState({ loading: false, error: null, stats })).catch((e) => setState({ loading: false, error: e.message, stats: null }))
  }, [])
  if (state.loading) return <Loading />
  if (state.error) return <ErrorState message={state.error} />
  const s = state.stats
  const kpis = [
    ['Korisnika', s.users], ['Trkača', s.runners], ['Volontera', s.volunteers], ['Na mapi (2 min)', s.live_positions],
    ['Aktivnih hitnih poziva', s.emergencies_active, s.emergencies_active > 0, '/admin/emergencies'],
    ['Trkača van rute', s.geofence_open, s.geofence_open > 0], ['Objavljenih vesti', s.posts_published], ['Nepročitanih poruka', s.messages_unread, false, '/admin/messages']
  ]
  const max = Math.max(1, ...s.by_category.map((c) => Number(c.runners)))
  return (
    <div>
      <div className="head"><div><h1>Pregled</h1><p className="muted" style={{ margin: 0 }}>Stanje sistema i statistika prijava.</p></div></div>
      <div className="kpis">
        {kpis.map(([label, value, alert, to]) => {
          const inner = <><strong>{value}</strong><span>{label}</span></>
          return to ? <Link key={label} to={to} className={`kpi ${alert ? 'alert' : ''}`} style={{ color: 'inherit', textDecoration: 'none' }}>{inner}</Link> : <div key={label} className={`kpi ${alert ? 'alert' : ''}`}>{inner}</div>
        })}
      </div>
      <div className="surface" style={{ marginBottom: 20 }}>
        <h3>Prijave po distanci</h3>
        {s.by_category.map((c) => (
          <div className="bar-row" key={c.name}><span>{c.name}</span><div className="bar"><i style={{ width: `${(c.runners / max) * 100}%` }} /></div><strong className="num">{c.runners}</strong></div>
        ))}
      </div>
      <div className="surface">
        <h3>Status trkača</h3>
        <div className="row">{s.by_status.map((b) => <span key={b.status} className="badge badge-blue">{b.status}: {b.total}</span>)}</div>
        {s.volunteers_unassigned > 0 && <p className="muted" style={{ marginTop: 16 }}>Volontera bez deonice: {s.volunteers_unassigned}. <Link to="/admin/volunteers">Dodeli deonice</Link></p>}
      </div>
    </div>
  )
}
