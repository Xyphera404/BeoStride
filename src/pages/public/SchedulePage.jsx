import { Empty, Loading, useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { formatDate } from '../../utils/format.js'

export function Schedule({ items, dark }) {
  if (!items.length) return <Empty title="Satnica još nije objavljena" />
  return (
    <ol className="timeline">
      {items.map((s) => (
        <li key={s.id}>
          <time>{s.start_time}</time>
          <div>
            <strong>{s.title}</strong>
            <span className={dark ? 'muted' : 'muted small'}>{[s.place, s.description].filter(Boolean).join(' · ')}</span>
          </div>
        </li>
      ))}
    </ol>
  )
}

export default function SchedulePage() {
  useDocumentTitle('Satnica')
  const { schedule, loading, isDemo } = useRace()
  const days = [...new Set(schedule.map((s) => s.event_date))]

  return (
    <>
      <div className="page-head">
        <div className="container"><h1>Satnica</h1><p>Program događaja i startovi svih trka.</p></div>
      </div>
      <section className="section">
        <div className="container narrow" style={{ maxWidth: 900 }}>
          {loading ? <Loading /> : days.length === 0 ? <Empty title="Satnica još nije objavljena" /> : days.map((d) => (
            <div key={d}>
              <div className="day-label">{formatDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
              <Schedule items={schedule.filter((s) => s.event_date === d)} />
            </div>
          ))}
          {isDemo && <p className="muted small" style={{ marginTop: 32 }}>Prikazana satnica je demonstraciona i nije zvanična.</p>}
        </div>
      </section>
    </>
  )
}
