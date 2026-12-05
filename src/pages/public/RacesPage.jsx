import { Link } from 'react-router-dom'
import { Empty, Loading, useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import { formatNumber, formatKm } from '../../utils/format.js'

export default function RacesPage() {
  useDocumentTitle('Trke')
  const { categories, loading, info } = useRace()
  return (
    <>
      <div className="page-head"><div className="container"><h1>Trke</h1><p>Od porodične šetnje do punog maratona. Izaberite distancu koja vama odgovara.</p></div></div>
      <section className="section">
        <div className="container">
          {loading ? <Loading /> : categories.length === 0 ? <Empty title="Kategorije još nisu objavljene" /> : (
            <div className="race-list">
              {categories.map((c) => (
                <div className="race-row" key={c.id}>
                  <div className="race-km">{formatKm(c.distance_km)}<small>km</small></div>
                  <div>
                    <h3>{c.name}</h3>
                    <p>{c.description}</p>
                    <p className="muted small">Prijavljeno: {c.registered}{c.max_participants ? ` od ${c.max_participants}` : ''}</p>
                  </div>
                  <div className="race-start"><small>Start</small>{c.start_time || '–'}</div>
                </div>
              ))}
            </div>
          )}
          {info.registration_open !== '0' && <p style={{ marginTop: 40 }}><Link className="btn arrow" to="/register">Prijavi se</Link></p>}
        </div>
      </section>
    </>
  )
}
