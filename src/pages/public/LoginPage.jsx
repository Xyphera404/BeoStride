import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Field, Notice, useDocumentTitle } from '../../components/ui.jsx'
import { homeFor, useAuth } from '../../context/AuthContext.jsx'

export default function LoginPage() {
  useDocumentTitle('Prijava')
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [state, setState] = useState({ busy: false, error: null })

  if (user) return <Navigate to={homeFor(user.role)} replace />

  const submit = async (event) => {
    event.preventDefault()
    if (!form.email.trim() || !form.password) {
      setState({ busy: false, error: 'Unesite email i lozinku.' })
      return
    }
    setState({ busy: true, error: null })
    try {
      const logged = await login({ email: form.email.trim(), password: form.password })
      navigate(location.state?.from || homeFor(logged.role), { replace: true })
    } catch (e) {
      setState({ busy: false, error: e.message })
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-art on-dark">
        <div className="eyebrow">Dobrodošli nazad</div>
        <h1>Prijava</h1>
        <p className="lead">Uključite praćenje, pratite svoju trku i upravljajte nalogom.</p>
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        {state.error && <Notice kind="error">{state.error}</Notice>}
        <Field label="Email" id="l-email">
          <input id="l-email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Lozinka" id="l-pass">
          <input id="l-pass" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <button className="btn" disabled={state.busy}>{state.busy ? 'Prijavljivanje…' : 'Prijavi se'}</button>
        <p style={{ marginTop: 24 }}>Nemate nalog? <Link to="/register">Registrujte se</Link></p>
      </form>
    </div>
  )
}
