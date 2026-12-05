import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Field, Notice, useDocumentTitle } from '../../components/ui.jsx'
import { homeFor, useAuth } from '../../context/AuthContext.jsx'
import { useRace } from '../../context/RaceContext.jsx'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export default function RegisterPage() {
  useDocumentTitle('Registracija')
  const { user, register } = useAuth()
  const { categories, info } = useRace()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    role: params.get('role') === 'volunteer' ? 'volunteer' : 'runner',
    name: '', email: '', password: '', phone: '', category_id: '', gender: '', birth_year: '', club: '', city: '', emergency_contact: '', accept_terms: false
  })
  const [errors, setErrors] = useState({})
  const [state, setState] = useState({ busy: false, error: null })

  if (user) return <Navigate to={homeFor(user.role)} replace />
  if (info.registration_open === '0') {
    return <section className="section container narrow center"><h1>Prijave su zatvorene</h1><p>Pratite vesti za sledeće izdanje.</p><Link className="btn" to="/news">Vesti</Link></section>
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const isRunner = form.role === 'runner'

  const validate = () => {
    const next = {}
    if (form.name.trim().length < 2) next.name = 'Unesite ime i prezime.'
    if (!EMAIL.test(form.email.trim())) next.email = 'Unesite ispravnu email adresu.'
    if (form.password.length < 8) next.password = 'Lozinka mora imati najmanje 8 karaktera.'
    if (isRunner && !form.category_id) next.category_id = 'Izaberite distancu.'
    if (isRunner && form.birth_year && (form.birth_year < 1930 || form.birth_year > new Date().getFullYear() - 8)) next.birth_year = 'Unesite ispravnu godinu rođenja.'
    if (!isRunner && !/^[0-9+()/\s-]{6,40}$/.test(form.phone)) next.phone = 'Telefon je obavezan za volontere.'
    if (!form.accept_terms) next.accept_terms = 'Morate prihvatiti uslove učešća.'
    return next
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length) return
    setState({ busy: true, error: null })
    const payload = { role: form.role, name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim() || undefined, accept_terms: true }
    if (isRunner) {
      Object.assign(payload, {
        category_id: Number(form.category_id), gender: form.gender || undefined, birth_year: form.birth_year ? Number(form.birth_year) : undefined,
        club: form.club.trim() || undefined, city: form.city.trim() || undefined, emergency_contact: form.emergency_contact.trim() || undefined
      })
    }
    try {
      const created = await register(payload)
      navigate(homeFor(created.role), { replace: true })
    } catch (e) {
      setErrors(e.fields || {})
      setState({ busy: false, error: e.message })
    }
  }

  const input = (key, label, props = {}) => (
    <Field label={label} id={`r-${key}`} error={errors[key]} hint={props.hint}>
      <input id={`r-${key}`} value={form[key]} onChange={set(key)} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `r-${key}-error` : undefined} {...props} hint={undefined} />
    </Field>
  )

  return (
    <div className="auth-wrap">
      <div className="auth-art on-dark">
        <div className="eyebrow">{info.name}</div>
        <h1>Prijava<br />za trku</h1>
        <p className="lead">Napravite nalog, izaberite distancu i dobijte startni broj. Volonteri biraju deonicu preko organizatora.</p>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        {state.error && <Notice kind="error">{state.error}</Notice>}
        <fieldset>
          <legend className="visually-hidden">Uloga</legend>
          <div className="role-pick">
            <label><input type="radio" name="role" value="runner" checked={isRunner} onChange={set('role')} />Trkač<small>Učestvujem u trci</small></label>
            <label><input type="radio" name="role" value="volunteer" checked={!isRunner} onChange={set('role')} />Volonter<small>Pomažem na deonici</small></label>
          </div>
        </fieldset>
        <div className="form-grid">
          {input('name', 'Ime i prezime', { type: 'text', autoComplete: 'name' })}
          {input('email', 'Email', { type: 'email', autoComplete: 'email' })}
          {input('password', 'Lozinka', { type: 'password', autoComplete: 'new-password', hint: 'Najmanje 8 karaktera.' })}
          {input('phone', isRunner ? 'Telefon (opciono)' : 'Telefon', { type: 'tel', autoComplete: 'tel' })}
        </div>
        {isRunner && (
          <>
            <Field label="Distanca" id="r-category_id" error={errors.category_id}>
              <select id="r-category_id" value={form.category_id} onChange={set('category_id')}>
                <option value="">Izaberite…</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <fieldset>
              <legend>Pol (opciono)</legend>
              <div className="choice-row">
                {[['M', 'Muški'], ['Z', 'Ženski']].map(([v, l]) => <label key={v} className="choice"><input type="radio" name="gender" checked={form.gender === v} onChange={() => setForm({ ...form, gender: v })} />{l}</label>)}
              </div>
            </fieldset>
            <div className="form-grid">
              {input('birth_year', 'Godina rođenja', { type: 'number', min: 1930, max: new Date().getFullYear() })}
              {input('city', 'Grad', { type: 'text' })}
              {input('club', 'Klub', { type: 'text' })}
              {input('emergency_contact', 'Kontakt za hitne slučajeve', { type: 'text', hint: 'Ime i telefon osobe.' })}
            </div>
          </>
        )}
        <div className={`field ${errors.accept_terms ? 'has-error' : ''}`}>
          <label className="choice"><input type="checkbox" checked={form.accept_terms} onChange={set('accept_terms')} />Prihvatam uslove učešća i obradu podataka potrebnih za organizaciju trke i praćenje uživo.</label>
          {errors.accept_terms && <span className="error">{errors.accept_terms}</span>}
        </div>
        <button className="btn" disabled={state.busy}>{state.busy ? 'Kreiranje naloga…' : 'Registruj se'}</button>
        <p style={{ marginTop: 24 }}>Već imate nalog? <Link to="/login">Prijavite se</Link></p>
      </form>
    </div>
  )
}
