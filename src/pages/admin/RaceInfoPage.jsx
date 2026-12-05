import { useEffect, useState } from 'react'
import { Badge, Field, Loading, Notice } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { api } from '../../services/api.js'
import { GENDER_LABELS, formatDuration, parseDuration } from '../../utils/format.js'
import CrudTable from './CrudTable.jsx'

const INFO_FIELDS = [
  ['name', 'Naziv trke'], ['edition', 'Izdanje (godina)'], ['date', 'Datum', 'date'], ['start_time', 'Vreme starta', 'time'],
  ['location', 'Lokacija'], ['start_place', 'Mesto starta'], ['finish_place', 'Mesto cilja'], ['tagline', 'Slogan'],
  ['contact_email', 'Kontakt email', 'email'], ['contact_phone', 'Kontakt telefon'], ['contact_address', 'Adresa'],
  ['social_instagram', 'Instagram link'], ['social_facebook', 'Facebook link'], ['social_youtube', 'YouTube link'], ['hero_image', 'Naslovna slika (putanja)']
]

function InfoForm() {
  const { reload } = useRace()
  const [form, setForm] = useState(null)
  const [state, setState] = useState({ busy: false, error: null, ok: false, fields: {} })
  useEffect(() => { api.admin.info.get().then(setForm) }, [])
  if (!form) return <Loading />
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? (e.target.checked ? '1' : '0') : e.target.value })
  const save = async (e) => {
    e.preventDefault()
    setState({ busy: true, error: null, ok: false, fields: {} })
    try {
      const body = Object.fromEntries(Object.entries(form).filter(([k]) => k !== 'short_name'))
      await api.admin.info.save(body)
      await reload()
      setState({ busy: false, error: null, ok: true, fields: {} })
    } catch (err) {
      setState({ busy: false, error: err.message, ok: false, fields: err.fields || {} })
    }
  }
  return (
    <form onSubmit={save} className="surface" noValidate>
      {state.ok && <Notice kind="ok">Informacije su sačuvane.</Notice>}
      {state.error && <Notice kind="error">{state.error}</Notice>}
      <div className="form-grid">
        {INFO_FIELDS.map(([k, label, type]) => (
          <Field key={k} label={label} id={`i-${k}`} error={state.fields[k]}><input id={`i-${k}`} type={type || 'text'} value={form[k] ?? ''} onChange={set(k)} /></Field>
        ))}
      </div>
      <Field label="Kratak uvod (početna strana)" id="i-intro" error={state.fields.intro}><textarea id="i-intro" style={{ minHeight: 90 }} value={form.intro ?? ''} onChange={set('intro')} /></Field>
      <Field label="O maratonu (paragrafi odvojeni praznim redom)" id="i-about" error={state.fields.about}><textarea id="i-about" value={form.about ?? ''} onChange={set('about')} /></Field>
      <label className="choice"><input type="checkbox" checked={form.date_confirmed === '1'} onChange={set('date_confirmed')} />Datum je potvrđen (prikazuje odbrojavanje)</label>
      <label className="choice" style={{ margin: '10px 0' }}><input type="checkbox" checked={form.registration_open === '1'} onChange={set('registration_open')} />Prijave su otvorene</label>
      <label className="choice" style={{ marginBottom: 20 }}><input type="checkbox" checked={form.demo_data === '1'} onChange={set('demo_data')} />Prikazani podaci su demonstracioni (prikazuje napomenu posetiocima)</label>
      <button className="btn" disabled={state.busy}>{state.busy ? 'Čuvanje…' : 'Sačuvaj'}</button>
    </form>
  )
}

const TABS = ['Osnovno', 'Distance', 'Satnica', 'Rezultati', 'Sponzori']

export default function RaceInfoPage() {
  const [tab, setTab] = useState(0)
  const { reload, categories } = useRace()
  const after = (fn) => async (...a) => { const r = await fn(...a); reload(); return r }
  const catOptions = categories.map((c) => [c.id, c.name])
  return (
    <div>
      <div className="head"><div><h1>Informacije o trci</h1><p className="muted" style={{ margin: 0 }}>Termini, distance, rezultati i sponzori.</p></div></div>
      <div className="tabs" role="tablist">{TABS.map((t, i) => <button key={t} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}>{t}</button>)}</div>
      {tab === 0 && <InfoForm />}
      {tab === 1 && (
        <CrudTable key="cat" title="Distance" load={() => api.admin.categories.list()}
          fields={[{ name: 'name', label: 'Naziv' }, { name: 'distance_km', label: 'Distanca (km)', type: 'number', step: '0.001' }, { name: 'start_time', label: 'Start', type: 'time' }, { name: 'max_participants', label: 'Limit učesnika', type: 'number' }, { name: 'sort_order', label: 'Redosled', type: 'number', default: 0 }, { name: 'is_active', label: 'Aktivna', type: 'checkbox', default: true }, { name: 'description', label: 'Opis', type: 'textarea', rows: 3 }]}
          columns={[{ key: 'name', label: 'Naziv' }, { key: 'distance_km', label: 'km', num: true }, { label: 'Start', render: (r) => r.start_time?.slice(0, 5) || '–' }, { label: 'Aktivna', render: (r) => (r.is_active ? <Badge kind="ok">Da</Badge> : <Badge>Ne</Badge>) }]}
          toForm={(r) => ({ ...r, start_time: r.start_time?.slice(0, 5) || '', max_participants: r.max_participants ?? '', is_active: !!Number(r.is_active) })}
          toBody={(f) => ({ ...f, distance_km: Number(f.distance_km), max_participants: f.max_participants === '' ? null : Number(f.max_participants), sort_order: Number(f.sort_order) || 0 })}
          onCreate={after(api.admin.categories.create)} onUpdate={after(api.admin.categories.update)} onRemove={after(api.admin.categories.remove)} />
      )}
      {tab === 2 && (
        <CrudTable key="sch" title="Satnica" load={() => api.admin.schedule.list()}
          fields={[{ name: 'event_date', label: 'Datum', type: 'date' }, { name: 'start_time', label: 'Vreme', type: 'time' }, { name: 'title', label: 'Naziv', wide: true }, { name: 'place', label: 'Mesto' }, { name: 'description', label: 'Opis' }]}
          columns={[{ key: 'event_date', label: 'Datum' }, { label: 'Vreme', render: (r) => r.start_time.slice(0, 5) }, { key: 'title', label: 'Naziv' }, { key: 'place', label: 'Mesto' }]}
          toForm={(r) => ({ ...r, start_time: r.start_time.slice(0, 5), place: r.place ?? '', description: r.description ?? '' })}
          toBody={(f) => ({ ...f, place: f.place || null, description: f.description || null })}
          onCreate={after(api.admin.schedule.create)} onUpdate={after(api.admin.schedule.update)} onRemove={after(api.admin.schedule.remove)} />
      )}
      {tab === 3 && (
        <CrudTable key="res" title="Rezultati" load={() => api.admin.results.list()} searchKeys={['runner_name']}
          fields={[{ name: 'edition_year', label: 'Godina', type: 'number', default: new Date().getFullYear() }, { name: 'category_id', label: 'Distanca', type: 'select', options: catOptions, allowEmpty: true }, { name: 'place', label: 'Mesto', type: 'number' }, { name: 'runner_name', label: 'Ime' }, { name: 'gender', label: 'Pol', type: 'select', options: Object.entries(GENDER_LABELS), default: 'M' }, { name: 'club', label: 'Klub' }, { name: 'finish_time', label: 'Vreme (h:mm:ss)', hint: 'npr. 2:19:47' }, { name: 'is_demo', label: 'Demonstracioni podatak', type: 'checkbox' }]}
          columns={[{ key: 'edition_year', label: 'Godina' }, { key: 'place', label: 'Mesto', num: true }, { key: 'runner_name', label: 'Ime' }, { key: 'gender', label: 'Pol' }, { label: 'Vreme', num: true, render: (r) => formatDuration(r.finish_time_sec) }, { label: 'Demo', render: (r) => (Number(r.is_demo) ? <Badge kind="warn">Demo</Badge> : '') }]}
          toForm={(r) => ({ ...r, category_id: r.category_id ?? '', club: r.club ?? '', finish_time: formatDuration(r.finish_time_sec), is_demo: !!Number(r.is_demo) })}
          toBody={(f) => {
            const sec = parseDuration(f.finish_time)
            if (sec === null) throw Object.assign(new Error('Vreme mora biti u formatu h:mm:ss.'), { fields: { finish_time: 'Format h:mm:ss.' } })
            return { edition_year: Number(f.edition_year), category_id: f.category_id === '' ? null : Number(f.category_id), place: Number(f.place), runner_name: f.runner_name, gender: f.gender, club: f.club || null, finish_time_sec: sec, is_demo: f.is_demo }
          }}
          onCreate={after(api.admin.results.create)} onUpdate={after(api.admin.results.update)} onRemove={after(api.admin.results.remove)} />
      )}
      {tab === 4 && (
        <CrudTable key="spo" title="Sponzori" emptyText="Nema sponzora. Dodajte prve partnere." load={() => api.admin.sponsors.list()}
          fields={[{ name: 'name', label: 'Naziv' }, { name: 'tier', label: 'Nivo', type: 'select', options: [['main', 'Glavni'], ['partner', 'Partner'], ['media', 'Medijski']], default: 'partner' }, { name: 'url', label: 'Link (https)' }, { name: 'logo_url', label: 'Logo (putanja ili https)' }, { name: 'sort_order', label: 'Redosled', type: 'number', default: 0 }, { name: 'is_active', label: 'Aktivan', type: 'checkbox', default: true }]}
          columns={[{ key: 'name', label: 'Naziv' }, { key: 'tier', label: 'Nivo' }, { key: 'url', label: 'Link' }]}
          toForm={(r) => ({ ...r, url: r.url ?? '', logo_url: r.logo_url ?? '', is_active: !!Number(r.is_active) })}
          toBody={(f) => ({ ...f, url: f.url || null, logo_url: f.logo_url || null, sort_order: Number(f.sort_order) || 0 })}
          onCreate={after(api.admin.sponsors.create)} onUpdate={after(api.admin.sponsors.update)} onRemove={after(api.admin.sponsors.remove)} />
      )}
    </div>
  )
}
