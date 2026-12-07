import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, ConfirmDialog, Empty, ErrorState, Loading, Notice } from '../../components/ui.jsx'
import { api } from '../../services/api.js'
import { EMERGENCY_STATUS, formatDate, formatDateTime, CONTACT_TOPICS } from '../../utils/format.js'
import CrudTable from './CrudTable.jsx'

export function PostsPage() {
  const fields = [
    { name: 'title', label: 'Naslov', wide: true },
    { name: 'status', label: 'Status', type: 'select', options: [['draft', 'Nacrt'], ['published', 'Objavljeno']], default: 'draft' },
    { name: 'cover_image', label: 'Naslovna slika (putanja)', hint: 'npr. /images/cover-route.jpg' },
    { name: 'excerpt', label: 'Kratak opis', type: 'textarea', rows: 2 },
    { name: 'body', label: 'Tekst (paragrafi odvojeni praznim redom)', type: 'textarea', rows: 10 }
  ]
  return (
    <CrudTable
      title="Vesti" subtitle="Objave na javnom sajtu" load={() => api.admin.posts.list()} searchKeys={['title']}
      filters={[{ key: 'status', label: 'Status', options: [['draft', 'Nacrt'], ['published', 'Objavljeno']] }]}
      fields={fields}
      columns={[
        { key: 'title', label: 'Naslov' }, { label: 'Status', render: (r) => <Badge kind={r.status === 'published' ? 'ok' : 'warn'}>{r.status === 'published' ? 'Objavljeno' : 'Nacrt'}</Badge> },
        { label: 'Objavljeno', render: (r) => (r.published_at ? formatDate(r.published_at) : '–') }, { key: 'author', label: 'Autor' }
      ]}
      rowActions={(r) => r.status === 'published' && <Link className="btn btn-outline btn-sm" to={`/news/${r.slug}`}>Otvori</Link>}
      
      toBody={(f) => ({ title: f.title, excerpt: f.excerpt || null, body: f.body, status: f.status, cover_image: f.cover_image || null })}
      onCreate={api.admin.posts.create} onUpdate={api.admin.posts.update} onRemove={api.admin.posts.remove}
    />
  )
}


export function EmergenciesPage() {
  const [state, setState] = useState({ loading: true, error: null, rows: [] })
  const [volunteers, setVolunteers] = useState([])
  const [filter, setFilter] = useState('')
  const [closing, setClosing] = useState(null)
  const [detail, setDetail] = useState(null)

  const load = useCallback(async () => {
    try {
      setState({ loading: false, error: null, rows: await api.emergencies({ status: filter || undefined }) })
    } catch (e) {
      setState({ loading: false, error: e.message, rows: [] })
    }
  }, [filter])

  useEffect(() => {
    load()
    const timer = setInterval(load, 10000)
    return () => clearInterval(timer)
  }, [load])
  useEffect(() => { api.admin.volunteers.list().then(setVolunteers).catch(() => {}) }, [])

  const run = async (body) => {
    try {
      await api.updateEmergency(body)
      await load()
    } catch (e) {
      setState((s) => ({ ...s, error: e.message }))
    }
  }
  const openDetail = async (id) => setDetail((await api.emergencies({ id }))[0])

  return (
    <div>
      <div className="head"><div><h1>Hitni pozivi</h1><p className="muted" style={{ margin: 0 }}>Pregled, dodela i zatvaranje. Osvežava se automatski.</p></div></div>
      <div className="toolbar">
        <select aria-label="Status" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Svi pozivi</option><option value="active">Aktivni</option>
          {Object.entries(EMERGENCY_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {state.loading ? <Loading /> : state.error ? <ErrorState message={state.error} onRetry={load} /> : state.rows.length === 0 ? <Empty title="Nema hitnih poziva" /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Vreme</th><th>Vrsta</th><th>Prijavio</th><th>Lokacija</th><th>Status</th><th>Zaduženi</th><th /></tr></thead>
          <tbody>{state.rows.map((e) => (
            <tr key={e.id}>
              <td>{formatDateTime(e.created_at)}</td><td>{e.type}{e.note && <div className="muted small">{e.note}</div>}</td>
              <td>{e.reporter_name || '–'}{e.bib_number ? ` (#${e.bib_number})` : ''}</td>
              <td>{e.latitude != null ? <a href={`https://www.openstreetmap.org/?mlat=${e.latitude}&mlon=${e.longitude}#map=17/${e.latitude}/${e.longitude}`} target="_blank" rel="noopener noreferrer">{e.latitude.toFixed(4)}, {e.longitude.toFixed(4)}</a> : 'Nije poslata'}</td>
              <td><Badge kind={e.status === 'sent' ? 'danger' : e.status === 'claimed' ? 'warn' : 'ok'}>{EMERGENCY_STATUS[e.status]}</Badge></td>
              <td>{e.status !== 'closed' ? (
                <select aria-label="Dodeli" value={e.assigned_to || ''} onChange={(ev) => ev.target.value && run({ id: e.id, assigned_to: Number(ev.target.value) })} style={{ minHeight: 36, minWidth: 150 }}>
                  <option value="">Nije dodeljeno</option>{volunteers.map((v) => <option key={v.user_id} value={v.user_id}>{v.name}</option>)}
                </select>) : e.assigned_name || '–'}</td>
              <td className="actions">
                <button className="btn btn-outline btn-sm" onClick={() => openDetail(e.id)}>Istorija</button>
                {e.status !== 'closed' && <button className="btn btn-sm" onClick={() => setClosing(e)}>Zatvori</button>}
              </td>
            </tr>))}
          </tbody></table></div>
      )}
      {closing && <ConfirmDialog title="Zatvaranje poziva" message={`Zatvoriti hitan poziv "${closing.type}"?`} confirmLabel="Zatvori poziv" onCancel={() => setClosing(null)} onConfirm={async () => { await run({ id: closing.id, status: 'closed' }); setClosing(null) }} />}
      {detail && (
        <ConfirmDialog title={`Poziv #${detail.id}`} confirmLabel="U redu" onCancel={() => setDetail(null)} onConfirm={() => setDetail(null)}
          message={<ul className="list-plain">{detail.history.map((h) => <li key={h.id}><span>{h.action === 'created' ? 'Kreiran' : h.action === 'assigned' ? 'Dodeljen' : `Status: ${EMERGENCY_STATUS[h.to_status] || h.to_status}`}{h.actor ? ` (${h.actor})` : ''}</span><span className="muted small">{formatDateTime(h.created_at)}</span></li>)}</ul>} />
      )}
    </div>
  )
}

export function MessagesPage() {
  const [state, setState] = useState({ loading: true, error: null, rows: [] })
  const [removing, setRemoving] = useState(null)
  const load = useCallback(() => api.admin.messages.list().then((rows) => setState({ loading: false, error: null, rows })).catch((e) => setState({ loading: false, error: e.message, rows: [] })), [])
  useEffect(() => { load() }, [load])
  return (
    <div>
      <div className="head"><div><h1>Poruke</h1><p className="muted" style={{ margin: 0 }}>Poruke sa kontakt forme.</p></div></div>
      {state.loading ? <Loading /> : state.error ? <ErrorState message={state.error} onRetry={load} /> : state.rows.length === 0 ? <Empty title="Nema poruka" /> : (
        <div className="stack">{state.rows.map((m) => (
          <article key={m.id} className="surface" style={{ borderLeft: Number(m.is_read) ? undefined : '4px solid var(--blue-600)' }}>
            <div className="row between"><strong>{m.name} · <a href={`mailto:${m.email}`}>{m.email}</a></strong><span className="muted small">{formatDateTime(m.created_at)}</span></div>
            <div className="muted small">{CONTACT_TOPICS[m.topic] || m.topic}</div>
            <p style={{ whiteSpace: 'pre-wrap', marginTop: 10 }}>{m.message}</p>
            <div className="row">
              {!Number(m.is_read) && <button className="btn btn-outline btn-sm" onClick={async () => { await api.admin.messages.read(m.id); load() }}>Označi kao pročitano</button>}
              <button className="btn btn-danger btn-sm" onClick={() => setRemoving(m)}>Obriši</button>
            </div>
          </article>))}</div>
      )}
      {removing && <ConfirmDialog danger title="Brisanje poruke" message="Obrisati ovu poruku?" confirmLabel="Obriši" onCancel={() => setRemoving(null)} onConfirm={async () => { await api.admin.messages.remove(removing.id); setRemoving(null); load() }} />}
    </div>
  )
}
