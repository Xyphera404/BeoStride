import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { homeFor, useAuth } from '../context/AuthContext.jsx'
import { ROLE_LABELS } from '../utils/format.js'
import Logo from './Logo.jsx'

const LINKS = [
  ['/', 'Početna', true],
  ['/about', 'O nama'],
  ['/races', 'Trke'],
  ['/route', 'Ruta'],
  ['/schedule', 'Satnica'],
  ['/live', 'Uživo'],
  ['/news', 'Vesti'],
  ['/results', 'Rezultati'],
  ['/contact', 'Kontakt']
]

export default function Navbar() {
  const { user, loading, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const menuRef = useRef(null)
  const timerRef = useRef(null)

  const closeAccount = () => {
    clearTimeout(timerRef.current)
    if (menuRef.current) menuRef.current.open = false
  }

  useEffect(() => {
    setOpen(false)
    closeAccount()
  }, [location.pathname])

  useEffect(() => {
    const onOutside = (e) => {
      if (menuRef.current?.open && !menuRef.current.contains(e.target)) closeAccount()
    }
    const onKey = (e) => e.key === 'Escape' && closeAccount()
    document.addEventListener('pointerdown', onOutside, true)
    document.addEventListener('mousedown', onOutside, true)
    document.addEventListener('touchstart', onOutside, true)
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timerRef.current)
      document.removeEventListener('pointerdown', onOutside, true)
      document.removeEventListener('mousedown', onOutside, true)
      document.removeEventListener('touchstart', onOutside, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const onLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className={`site-header ${open ? 'open' : ''}`}>
      <div className="container header-inner">
        <Link to="/" className="wordmark" aria-label="BeoStride, početna strana">
          <Logo />
          <span>Beo<b>Stride</b></span>
        </Link>
        <button className="menu-toggle" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)} aria-label={open ? 'Zatvori meni' : 'Otvori meni'}>
          <span />
        </button>
        <nav className="nav" id="main-nav" aria-label="Glavna navigacija">
          {LINKS.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          {loading ? null : user ? (
            <details
              className="account-menu"
              ref={menuRef}
              onMouseEnter={() => clearTimeout(timerRef.current)}
              onMouseLeave={() => {
                clearTimeout(timerRef.current)
                timerRef.current = setTimeout(closeAccount, 350)
              }}
            >
              <summary>
                <span className="avatar" aria-hidden="true">{user.name.charAt(0)}</span>
                <span>{user.name.split(' ')[0]}</span>
              </summary>
              <div className="account-panel" onClick={(e) => e.target.closest('a, button') && closeAccount()}>
                <div className="who">
                  <strong>{user.name}</strong>
                  <div className="muted small">{ROLE_LABELS[user.role]}</div>
                </div>
                <Link to={homeFor(user.role)}>{user.role === 'admin' ? 'Admin panel' : 'Moja aplikacija'}</Link>
                {user.role === 'runner' && <Link to="/runner/stats">Moja statistika</Link>}
                <button onClick={onLogout}>Odjava</button>
              </div>
            </details>
          ) : (
            <>
              <Link className="btn btn-outline btn-sm" to="/login">Prijava</Link>
              <Link className="btn btn-lime btn-sm" to="/register">Registracija</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
