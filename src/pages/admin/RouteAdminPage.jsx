import { useEffect, useMemo, useState } from 'react'
import LiveMap from '../../components/LiveMap.jsx'
import { ConfirmDialog, Field, Loading, Notice } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { api } from '../../services/api.js'
import { routeThrough } from '../../services/osrm.js'
import { formatNumber, haversine } from '../../utils/format.js'

const toGeo = (name, coords) => ({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { name }, geometry: { type: 'LineString', coordinates: coords } }] })

function lengthKm(coords) {
  let m = 0
  for (let i = 1; i < coords.length; i++) m += haversine([coords[i - 1][1], coords[i - 1][0]], [coords[i][1], coords[i][0]])
  return m / 1000
}

function parseWaypoints(text) {
  const points = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[,;\s]+/).map(Number))
  if (points.some((p) => p.length < 2 || p.some(Number.isNaN) || Math.abs(p[0]) > 90 || Math.abs(p[1]) > 180)) throw new Error('Svaka linija mora biti u formatu "lat, lng".')
  return points
}

export default function RouteAdminPage() {
  const { routes, loading, reload } = useRace()
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(null)
  const [waypointText, setWaypointText] = useState('')
  const [geoText, setGeoText] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    if (loading) return
    const current = selected === 'new' ? null : routes.find((r) => r.id === selected) || routes[0]
    if (selected === 'new') {
      setForm({ id: null, name: '', coords: [], sections: [], is_primary: false })
    } else if (current) {
      setSelected(current.id)
      setForm({ id: current.id, name: current.name, coords: current.geojson.features[0].geometry.coordinates, sections: current.sections, is_primary: current.is_primary })
    }
    setMsg(null)
    setWaypointText('')
    setGeoText('')
  }, [loading, routes, selected])

  const previewRoute = useMemo(() => (form?.coords.length > 1 ? { id: 0, name: form.name, distance_km: lengthKm(form.coords), geojson: toGeo(form.name, form.coords), sections: form.sections } : null), [form])
  if (loading || !form) return <Loading />

  const fail = (text) => setMsg({ kind: 'error', text })

  const calc = async () => {
    try {
      const pts = parseWaypoints(waypointText)
      setBusy(true)
      const result = await routeThrough(pts)
      setForm({ ...form, coords: result.coordinates.map(([lng, lat]) => [lng, lat]) })
      setMsg({ kind: 'ok', text: `OSRM ruta izračunata: ${formatNumber(result.distanceKm)} km. Sačuvajte da bi važila.` })
    } catch (e) {
      fail(e.message)
    } finally {
      setBusy(false)
    }
  }

  const importGeo = () => {
    try {
      const parsed = JSON.parse(geoText)
      const geometry = parsed.type === 'FeatureCollection' ? parsed.features[0].geometry : parsed.type === 'Feature' ? parsed.geometry : parsed
      if (geometry.type !== 'LineString') throw new Error()
      setForm({ ...form, coords: geometry.coordinates.map(([lng, lat]) => [lng, lat]) })
      setMsg({ kind: 'ok', text: 'GeoJSON učitan. Sačuvajte da bi važio.' })
    } catch {
      fail('Neispravan GeoJSON. Očekuje se LineString.')
    }
  }

  const autoSections = () => {
    const total = lengthKm(form.coords)
    const n = Math.max(1, Math.round(total / 4))
    setForm({ ...form, sections: Array.from({ length: n }, (_, i) => ({ id: form.sections[i]?.id, name: form.sections[i]?.name || `Deonica ${i + 1}`, start_km: +((total / n) * i).toFixed(3), end_km: +((total / n) * (i + 1)).toFixed(3) })) })
  }

  const setSection = (i, key, value) => setForm({ ...form, sections: form.sections.map((s, j) => (j === i ? { ...s, [key]: value } : s)) })

  const save = async () => {
    if (form.name.trim().length < 2) return fail('Unesite naziv rute.')
    if (form.coords.length < 2) return fail('Ruta mora imati putanju.')
    setBusy(true)
    try {
      const body = { name: form.name.trim(), geojson: toGeo(form.name.trim(), form.coords), sections: form.sections.map((s) => ({ id: s.id, name: s.name, start_km: Number(s.start_km), end_km: Number(s.end_km) })) }
      const result = form.id ? await api.admin.route.update({ ...body, id: form.id }) : await api.admin.route.create(body)
      await reload()
      setSelected(result.id)
      setMsg({ kind: 'ok', text: `Ruta je sačuvana (${formatNumber(result.distance_km)} km). GPS servis učitava izmene u roku od jednog minuta.` })
    } catch (e) {
      fail(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="head"><div><h1>Ruta</h1><p className="muted" style={{ margin: 0 }}>Zvanična staza, deonice i geofence osnova.</p></div></div>
      <div className="toolbar">
        <select aria-label="Ruta" value={selected ?? ''} onChange={(e) => setSelected(e.target.value === 'new' ? 'new' : Number(e.target.value))}>
          {routes.map((r) => <option key={r.id} value={r.id}>{r.name}{r.is_primary ? ' (glavna)' : ''}</option>)}
          <option value="new">+ Nova ruta</option>
        </select>
        {form.id && !form.is_primary && <button className="btn btn-danger btn-sm" onClick={() => setRemoving(true)}>Obriši rutu</button>}
      </div>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div style={{ height: 420, marginBottom: 24 }}>
        <LiveMap route={previewRoute} height={420} sections emptyNote="Unesite waypoint-e ili GeoJSON da vidite rutu." />
      </div>
      <div className="surface" style={{ marginBottom: 20 }}>
        <Field label="Naziv rute" id="rt-name"><input id="rt-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <p className="muted">Dužina: <strong>{previewRoute ? `${formatNumber(previewRoute.distance_km)} km` : '–'}</strong> · tačaka: {form.coords.length}</p>
        <div className="split" style={{ alignItems: 'start' }}>
          <div>
            <Field label="Waypoint-i (lat, lng po liniji)" id="rt-wp" hint="Putanja se računa preko OSRM servisa (pešački profil).">
              <textarea id="rt-wp" value={waypointText} onChange={(e) => setWaypointText(e.target.value)} placeholder={'44.8115, 20.4655\n44.8025, 20.4665\n44.8115, 20.4655'} style={{ minHeight: 120 }} />
            </Field>
            <button className="btn btn-outline btn-sm" onClick={calc} disabled={busy || !waypointText.trim()}>Izračunaj preko OSRM</button>
          </div>
          <div>
            <Field label="Ili nalepite GeoJSON (LineString)" id="rt-geo">
              <textarea id="rt-geo" value={geoText} onChange={(e) => setGeoText(e.target.value)} style={{ minHeight: 120 }} />
            </Field>
            <button className="btn btn-outline btn-sm" onClick={importGeo} disabled={!geoText.trim()}>Učitaj GeoJSON</button>
          </div>
        </div>
      </div>
      <div className="surface" style={{ marginBottom: 20 }}>
        <div className="row between"><h3 style={{ margin: 0 }}>Deonice</h3><div className="row">
          <button className="btn btn-outline btn-sm" onClick={autoSections} disabled={form.coords.length < 2}>Podeli automatski</button>
          <button className="btn btn-outline btn-sm" onClick={() => setForm({ ...form, sections: [...form.sections, { name: `Deonica ${form.sections.length + 1}`, start_km: 0, end_km: 1 }] })}>Dodaj</button></div></div>
        {form.sections.map((s, i) => (
          <div key={s.id ?? i} className="row" style={{ marginTop: 12, alignItems: 'flex-end' }}>
            <div className="grow" style={{ minWidth: 160 }}><label className="small" htmlFor={`s-n-${i}`}>Naziv</label><input id={`s-n-${i}`} value={s.name} onChange={(e) => setSection(i, 'name', e.target.value)} /></div>
            <div style={{ width: 110 }}><label className="small" htmlFor={`s-a-${i}`}>Od km</label><input id={`s-a-${i}`} type="number" step="0.001" value={s.start_km} onChange={(e) => setSection(i, 'start_km', e.target.value)} /></div>
            <div style={{ width: 110 }}><label className="small" htmlFor={`s-b-${i}`}>Do km</label><input id={`s-b-${i}`} type="number" step="0.001" value={s.end_km} onChange={(e) => setSection(i, 'end_km', e.target.value)} /></div>
            <button className="btn btn-danger btn-sm" onClick={() => setForm({ ...form, sections: form.sections.filter((_, j) => j !== i) })}>Ukloni</button>
          </div>
        ))}
      </div>
      <button className="btn" onClick={save} disabled={busy}>{busy ? 'Čuvanje…' : 'Sačuvaj rutu'}</button>
      {removing && <ConfirmDialog danger title="Brisanje rute" message={`Obrisati rutu "${form.name}"? Deonice i povezani geofence događaji biće obrisani.`} confirmLabel="Obriši" onCancel={() => setRemoving(false)} onConfirm={async () => { await api.admin.route.remove(form.id); setRemoving(false); setSelected(null); reload() }} />}
    </div>
  )
}
