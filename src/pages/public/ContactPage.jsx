import { useState } from 'react'
import { Field, Notice, useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { api } from '../../services/api.js'
import { CONTACT_TOPICS } from '../../utils/format.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function ContactPage() {
  useDocumentTitle('Kontakt')
  const { info } = useRace()
  const [form, setForm] = useState({ name: '', email: '', topic: 'general', message: '', website: '', agree: false })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ busy: false, error: null, done: false })
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const validate = () => {
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Unesite ime i prezime.'
    if (!EMAIL.test(form.email.trim())) next.email = 'Unesite ispravnu email adresu.'
    if (form.message.trim().length < 10) next.message = 'Poruka mora imati najmanje 10 karaktera.'
    if (!form.agree) next.agree = 'Potrebna je saglasnost.'
    return next
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return
    setStatus({ busy: true, error: null, done: false })
    try {
      await api.contact({ name: form.name.trim(), email: form.email.trim(), topic: form.topic, message: form.message.trim(), website: form.website })
      setStatus({ busy: false, error: null, done: true })
      setForm({ name: '', email: '', topic: 'general', message: '', website: '', agree: false })
    } catch (e) {
      setErrors(e.fields || {})
      setStatus({ busy: false, error: e.message, done: false })
    }
  }

  return (
    <>
      <div className="page-head"><div className="container"><h1>Kontakt</h1><p>Pitanja o trci, prijavama ili volontiranju? Javite nam se.</p></div></div>
      <section className="section">
        <div className="container split split-wide" style={{ alignItems: 'start' }}>
          <div>
            <h3>Organizacija</h3>
            <p>{info.contact_address}</p>
            {info.contact_email && <p><a href={`mailto:${info.contact_email}`}>{info.contact_email}</a></p>}
            {info.contact_phone && <p>{info.contact_phone}</p>}
          </div>
          <form onSubmit={submit} noValidate>
            {status.done && <Notice kind="ok">Hvala, vaša poruka je primljena. Javićemo vam se uskoro.</Notice>}
            {status.error && <Notice kind="error">{status.error}</Notice>}
            <div className="form-grid">
              <Field label="Ime i prezime" id="c-name" error={errors.name}>
                <input id="c-name" type="text" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'c-name-error' : undefined} />
              </Field>
              <Field label="Email" id="c-email" error={errors.email}>
                <input id="c-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'c-email-error' : undefined} />
              </Field>
            </div>
            <Field label="Tema" id="c-topic">
              <select id="c-topic" value={form.topic} onChange={set('topic')}>
                {Object.entries(CONTACT_TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Poruka" id="c-message" error={errors.message} hint={`${form.message.length}/3000`}>
              <textarea id="c-message" value={form.message} maxLength={3000} onChange={set('message')} aria-invalid={!!errors.message} aria-describedby={errors.message ? 'c-message-error' : undefined} />
            </Field>
            <div className="honeypot" aria-hidden="true"><label>Web sajt<input type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></label></div>
            <div className={`field ${errors.agree ? 'has-error' : ''}`}>
              <label className="choice"><input type="checkbox" checked={form.agree} onChange={set('agree')} />Slažem se da organizator obradi moje podatke radi odgovora na poruku.</label>
              {errors.agree && <span className="error">{errors.agree}</span>}
            </div>
            <button className="btn" disabled={status.busy}>{status.busy ? 'Šaljem…' : 'Pošalji poruku'}</button>
          </form>
        </div>
      </section>
    </>
  )
}
