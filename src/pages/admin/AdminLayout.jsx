import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useDocumentTitle } from '../../components/ui.jsx'
import { api } from '../../services/api.js'

const ITEMS = [
  ['/admin', 'Pregled', true],
  ['/admin/users', 'Korisnici'],
  ['/admin/runners', 'Trkači'],
  ['/admin/volunteers', 'Volonteri'],
  ['/admin/race', 'Informacije o trci'],
  ['/admin/route', 'Ruta'],
  ['/admin/posts', 'Vesti'],
  ['/admin/emergencies', 'Hitni pozivi', false, 'emergencies_active'],
  ['/admin/messages', 'Poruke', false, 'messages_unread']
]

export default function AdminLayout() {
  useDocumentTitle('Admin')
  const [counts, setCounts] = useState({})
  useEffect(() => {
    const load = () => api.admin.stats().then(setCounts).catch(() => {})
    load()
    const timer = setInterval(load, 15000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="admin-layout">
      <nav className="admin-nav" aria-label="Administracija">
        {ITEMS.map(([to, label, end, badge]) => (
          <NavLink key={to} to={to} end={end}>
            {label}
            {badge && counts[badge] > 0 && <span className="count" aria-label={`${counts[badge]} novih`}>{counts[badge]}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="admin-main"><Outlet /></div>
    </div>
  )
}
