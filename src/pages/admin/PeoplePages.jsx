import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui.jsx'
import { api } from '../../services/api.js'
import { GENDER_LABELS, ROLE_LABELS, RUNNER_STATUS, formatDateTime, formatPace } from '../../utils/format.js'
import CrudTable from './CrudTable.jsx'

const numOrNull = (v) => (v === '' || v === null || v === undefined ? null : Number(v))
const strOrNull = (v) => (v === '' || v === undefined ? null : v)

export function UsersPage() {
  const fields = [
    { name: 'name', label: 'Ime i prezime' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'role', label: 'Uloga', type: 'select', options: Object.entries(ROLE_LABELS) },
    { name: 'phone', label: 'Telefon', type: 'tel' },
    { name: 'password', label: 'Lozinka', type: 'password', hint: 'Prilikom izmene ostavite prazno da ostane ista.' }
  ]
  return (
    <CrudTable
      title="Korisnici" subtitle="Nalozi i uloge"
      load={() => api.admin.users.list()} searchKeys={['name', 'email']}
      filters={[{ key: 'role', label: 'Uloga', options: Object.entries(ROLE_LABELS) }]}
      fields={fields} createFields={fields.map((f) => (f.name === 'role' ? { ...f, default: 'runner' } : f))}
      columns={[
        { key: 'name', label: 'Ime' }, { key: 'email', label: 'Email' },
        { label: 'Uloga', render: (r) => <Badge kind={r.role === 'admin' ? 'blue' : ''}>{ROLE_LABELS[r.role]}</Badge> },
        { key: 'phone', label: 'Telefon' }, { label: 'Kreiran', render: (r) => formatDateTime(r.created_at) }
      ]}
      toBody={(f) => ({ name: f.name, email: f.email, role: f.role, phone: strOrNull(f.phone), password: f.password || undefined })}
      onCreate={api.admin.users.create} onUpdate={api.admin.users.update} onRemove={api.admin.users.remove}
    />
  )
}

export function RunnersPage() {
  const [categories, setCategories] = useState([])
  useEffect(() => { api.raceInfo().then((d) => setCategories(d.categories)).catch(() => {}) }, [])
  const catOptions = categories.map((c) => [c.id, c.name])
  const base = [
    { name: 'name', label: 'Ime i prezime' },
    { name: 'bib_number', label: 'Startni broj', type: 'number', min: 1, max: 9999, hint: 'Ostavite prazno za automatski broj.' },
    { name: 'category_id', label: 'Distanca', type: 'select', options: catOptions, allowEmpty: true },
    { name: 'status', label: 'Status', type: 'select', options: Object.entries(RUNNER_STATUS) },
    { name: 'gender', label: 'Pol', type: 'select', options: Object.entries(GENDER_LABELS), allowEmpty: true },
    { name: 'birth_year', label: 'Godina rođenja', type: 'number' },
    { name: 'club', label: 'Klub' }, { name: 'city', label: 'Grad' }, { name: 'phone', label: 'Telefon', type: 'tel' },
    { name: 'emergency_contact', label: 'Kontakt za hitne slučajeve', wide: true }
  ]
  const createFields = [...base.slice(0, 1), { name: 'email', label: 'Email', type: 'email' }, { name: 'password', label: 'Lozinka', type: 'password' }, ...base.slice(1)].map((f) => (f.name === 'status' ? { ...f, default: 'registered' } : f))
  return (
    <CrudTable
      title="Trkači" subtitle="Evidencija trkača i startni brojevi"
      load={() => api.admin.runners.list()} searchKeys={['name', 'email', 'club', 'bib_number']}
      filters={[{ key: 'category_id', label: 'Distanca', options: catOptions }, { key: 'status', label: 'Status', options: Object.entries(RUNNER_STATUS) }]}
      fields={base} createFields={createFields}
      columns={[
        { key: 'bib_number', label: 'Br.', num: true }, { key: 'name', label: 'Ime' }, { key: 'category_name', label: 'Distanca' },
        { key: 'club', label: 'Klub' }, { label: 'Status', render: (r) => <Badge kind={r.status === 'started' ? 'ok' : ''}>{RUNNER_STATUS[r.status]}</Badge> },
        { label: 'Najbolji tempo', num: true, render: (r) => (r.best_pace_sec ? `${formatPace(r.best_pace_sec)}` : '–') }
      ]}
      toForm={(r) => ({ ...r, bib_number: r.bib_number ?? '', category_id: r.category_id ?? '', gender: r.gender ?? '', birth_year: r.birth_year ?? '', phone: r.phone ?? '' })}
      toBody={(f) => ({
        name: f.name, email: f.email, password: f.password, bib_number: numOrNull(f.bib_number), category_id: numOrNull(f.category_id), status: f.status,
        gender: strOrNull(f.gender), birth_year: numOrNull(f.birth_year), club: strOrNull(f.club), city: strOrNull(f.city), phone: strOrNull(f.phone), emergency_contact: strOrNull(f.emergency_contact)
      })}
      onCreate={api.admin.runners.create} onUpdate={api.admin.runners.update} onRemove={api.admin.runners.remove}
    />
  )
}

export function VolunteersPage() {
  const [sections, setSections] = useState([])
  useEffect(() => { api.routes().then((routes) => setSections(routes.flatMap((r) => r.sections))).catch(() => {}) }, [])
  const sectionOptions = sections.map((s) => [s.id, s.name])
  const base = [
    { name: 'name', label: 'Ime i prezime' },
    { name: 'phone', label: 'Telefon', type: 'tel' },
    { name: 'section_id', label: 'Deonica', type: 'select', options: sectionOptions, allowEmpty: true, emptyLabel: 'Nije dodeljena' },
    { name: 'notes', label: 'Napomena', wide: true }
  ]
  const createFields = [base[0], { name: 'email', label: 'Email', type: 'email' }, { name: 'password', label: 'Lozinka', type: 'password' }, ...base.slice(1)]
  return (
    <CrudTable
      title="Volonteri" subtitle="Dodela deonica i kontakt podaci"
      load={() => api.admin.volunteers.list()} searchKeys={['name', 'email', 'section_name']}
      filters={[{ key: 'section_id', label: 'Deonica', options: sectionOptions }]}
      fields={base} createFields={createFields}
      columns={[{ key: 'name', label: 'Ime' }, { key: 'email', label: 'Email' }, { key: 'phone', label: 'Telefon' }, { label: 'Deonica', render: (r) => r.section_name || <Badge kind="warn">Nije dodeljena</Badge> }]}
      toForm={(r) => ({ ...r, section_id: r.section_id ?? '', phone: r.phone ?? '', notes: r.notes ?? '' })}
      toBody={(f) => ({ name: f.name, email: f.email, password: f.password, phone: f.phone, section_id: numOrNull(f.section_id), notes: strOrNull(f.notes) })}
      onCreate={api.admin.volunteers.create} onUpdate={api.admin.volunteers.update} onRemove={api.admin.volunteers.remove}
    />
  )
}
