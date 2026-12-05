import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Countdown from '../../components/Countdown.jsx'
import LiveMap from '../../components/LiveMap.jsx'
import PostCard from '../../components/PostCard.jsx'
import { Empty, Icon, Loading, useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { api } from '../../services/api.js'
import { formatDate, formatDuration, formatKm, formatNumber, formatPace } from '../../utils/format.js'
import Sponsors from '../../components/Sponsors.jsx'
import { Schedule } from './SchedulePage.jsx'

function HeroArt() {
  const d = 'M20 420 C120 380 130 300 210 300 S300 380 380 330 S470 180 560 220 S640 340 720 280 S800 90 840 60'
  return (
    <svg className="hero-art" viewBox="0 0 860 480" aria-hidden="true">
      <path className="glow" d={d} />
      <path className="line" d={d} />
    </svg>
  )
}

export default function HomePage() {
  useDocumentTitle()
  const race = useRace()
  const { info, categories, schedule, stats, counts, route, loading } = race
  const [posts, setPosts] = useState(null)

  useEffect(() => {
    api.posts({ limit: 3 }).then(setPosts).catch(() => setPosts([]))
  }, [])

  if (loading) return <Loading />

  const target = info.date && info.date_confirmed === '1' ? new Date(`${info.date}T${info.start_time || '09:00'}:00`).getTime() : null
  const upcoming = target && target > Date.now()

  return (
    <>
      <section className="hero">
        {info.hero_image && <img className="hero-photo" src={info.hero_image} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />}
        <HeroArt />
        <div className="container hero-inner">
          <div className="eyebrow">{info.edition ? `Izdanje ${info.edition}` : 'Beograd'}</div>
          <h1>
            Beogradski
            <em>maraton</em>
          </h1>
          <p className="lead">{info.intro}</p>
          <div className="hero-meta">
            {info.date && <span><Icon name="calendar" />{formatDate(info.date)}</span>}
            {info.start_place && <span><Icon name="pin" />{info.start_place}</span>}
            {route && <span><Icon name="flag" />{formatNumber(route.distance_km)} km staza</span>}
          </div>
          <div className="row">
            {info.registration_open !== '0' && <Link to="/register" className="btn btn-lime arrow">Prijavi se</Link>}
            <Link to="/route" className="btn btn-outline">Pogledaj rutu</Link>
          </div>
          {upcoming && <Countdown target={target} />}
        </div>
      </section>

      <section className="section">
        <div className="container split split-wide">
          <div>
            <div className="eyebrow">O trci</div>
            <h2>Grad koji trči</h2>
          </div>
          <div>
            {(info.about || '').split('\n\n').slice(0, 2).map((p) => <p key={p} className="lead">{p}</p>)}
            <Link to="/about" className="btn btn-outline arrow">Saznaj više</Link>
          </div>
        </div>
      </section>

      <section className="section bg-mist">
        <div className="container">
          <div className="eyebrow">Trke</div>
          <h2>Izaberi svoju distancu</h2>
          {categories.length ? (
            <div className="race-list">
              {categories.map((c) => (
                <div className="race-row" key={c.id}>
                  <div className="race-km">{formatKm(c.distance_km)}<small>km</small></div>
                  <div><h3>{c.name}</h3><p>{c.description}</p></div>
                  <div className="race-start"><small>Start</small>{c.start_time || '–'}</div>
                </div>
              ))}
            </div>
          ) : <Empty title="Kategorije još nisu objavljene" />}
          <p style={{ marginTop: 24 }}><Link to="/races" className="arrow btn btn-outline">Sve o trkama</Link></p>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <div className="eyebrow">Ruta</div>
            <h2>Kroz srce Beograda</h2>
            {route ? (
              <dl style={{ margin: '0 0 24px' }}>
                {[['Dužina rute', `${formatNumber(route.distance_km)} km`], ['Start', info.start_place], ['Cilj', info.finish_place], ['Deonice', route.sections.length]].map(([k, v]) => v ? (
                  <div key={k} className="row between" style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
                    <dt className="muted">{k}</dt><dd style={{ margin: 0, fontWeight: 600 }}>{v}</dd>
                  </div>
                ) : null)}
              </dl>
            ) : <p className="muted">Ruta još nije objavljena.</p>}
            <Link to="/route" className="btn arrow">Cela ruta</Link>
          </div>
          <div style={{ height: 460 }}>
            <LiveMap route={route} height={460} toolbar={false} emptyNote="Ruta još nije objavljena." />
          </div>
        </div>
      </section>

      <section className="section bg-navy">
        <div className="container split split-wide">
          <div>
            <div className="eyebrow">Satnica</div>
            <h2>Dan trke</h2>
            <Link to="/schedule" className="btn btn-outline arrow">Cela satnica</Link>
          </div>
          <Schedule items={schedule.filter((s) => s.event_date === info.date)} dark />
        </div>
      </section>

      <section className="section-tight bg-navy" style={{ borderTop: '1px solid rgba(255,255,255,.12)' }}>
        <div className="container stat-strip">
          <div><strong>{counts.runners}</strong><span>Prijavljenih trkača</span></div>
          <div><strong>{counts.volunteers}</strong><span>Volontera</span></div>
          {stats && <div><strong>{stats.finishers}</strong><span>Završilo {stats.year}.</span></div>}
          {stats?.avg_pace_sec && <div><strong>{formatPace(stats.avg_pace_sec)}</strong><span>Prosečan tempo min/km</span></div>}
          {stats?.best_time_sec && <div><strong>{formatDuration(stats.best_time_sec)}</strong><span>Najbolje vreme</span></div>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            <div><div className="eyebrow">Vesti</div><h2 style={{ marginBottom: 0 }}>Iz organizacije</h2></div>
            <Link to="/news" className="btn btn-outline arrow">Sve vesti</Link>
          </div>
          <div style={{ marginTop: 40 }}>
            {posts === null ? <Loading /> : posts.length === 0 ? <Empty title="Još nema objava" /> : (
              <div className="news-feature">
                <PostCard post={posts[0]} big />
                <div className="news-side">{posts.slice(1).map((p) => <PostCard key={p.id} post={p} />)}</div>
              </div>
            )}
          </div>
        </div>
      </section>

      {info.registration_open !== '0' && (
        <section className="cta-band section">
          <div className="container" style={{ position: 'relative' }}>
            <h2>Budi deo<br />priče</h2>
            <p className="lead" style={{ color: '#e6edff' }}>Registruj nalog, izaberi distancu i prati svoju trku uživo na mapi.</p>
            <div className="row"><Link to="/register" className="btn btn-lime arrow">Prijavi se za trku</Link><Link to="/register?role=volunteer" className="btn btn-outline">Postani volonter</Link></div>
          </div>
        </section>
      )}

      <section className="section-tight">
        <div className="container">
          <div className="eyebrow">Partneri</div>
          <Sponsors />
        </div>
      </section>
    </>
  )
}
