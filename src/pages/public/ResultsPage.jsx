import { useMemo, useState } from 'react'
import { Empty, Loading, useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { GENDER_LABELS, formatDuration, formatPace } from '../../utils/format.js'

export default function ResultsPage() {
  useDocumentTitle('Rezultati')
  const { results, stats, loading, isDemo } = useRace()
  const [gender, setGender] = useState('M')
  const [query, setQuery] = useState('')
  const rows = useMemo(
    () => results.filter((r) => r.gender === gender && r.runner_name.toLowerCase().includes(query.trim().toLowerCase())),
    [results, gender, query]
  )

  return (
    <>
      <div className="page-head"><div className="container"><h1>Rezultati</h1><p>{stats ? `Izdanje ${stats.year}.` : 'Rezultati i statistika trke.'}</p></div></div>
      <section className="section">
        <div className="container">
          {loading ? <Loading /> : results.length === 0 ? <Empty title="Rezultati još nisu objavljeni" /> : (
            <>
              {isDemo && <div className="notice notice-warn">Prikazani rezultati su demonstracioni primeri i ne predstavljaju zvanične rezultate.</div>}
              {stats && (
                <div className="stat-strip bg-navy" style={{ padding: 32, marginBottom: 40 }}>
                  <div><strong>{stats.finishers}</strong><span>Završilo trku</span></div>
                  <div><strong>{formatPace(stats.avg_pace_sec)}</strong><span>Prosečan tempo min/km</span></div>
                  <div><strong>{formatDuration(stats.best_time_sec)}</strong><span>Najbolje vreme</span></div>
                </div>
              )}
              <div className="toolbar">
                <div className="tabs" role="tablist" style={{ marginBottom: 0, borderBottom: 0 }}>
                  {Object.entries(GENDER_LABELS).map(([k, label]) => (
                    <button key={k} role="tab" aria-selected={gender === k} onClick={() => setGender(k)}>{label}</button>
                  ))}
                </div>
                <input type="search" placeholder="Pretraga po imenu" aria-label="Pretraga po imenu" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Mesto</th><th>Ime</th><th>Klub</th><th>Kategorija</th><th>Vreme</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}><td className="num"><strong>{r.place}</strong></td><td>{r.runner_name}</td><td>{r.club || '–'}</td><td>{r.category || '–'}</td><td className="num">{formatDuration(r.finish_time_sec)}</td></tr>
                    ))}
                    {rows.length === 0 && <tr><td colSpan={5} className="center muted">Nema rezultata za zadatu pretragu.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  )
}
