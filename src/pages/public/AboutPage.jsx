import { Link } from 'react-router-dom'
import { Loading, useDocumentTitle } from '../../components/ui.jsx'
import { useRace } from '../../context/RaceContext.jsx'
import Sponsors from '../../components/Sponsors.jsx'

const PILLARS = [
  ['Praćenje uživo', 'Svaki trkač koji uključi praćenje vidljiv je na mapi, a porodica i prijatelji mogu da ga prate od starta do cilja.'],
  ['Volonteri na deonicama', 'Svaka deonica staze ima svoje volontere koji znaju ko im stiže i gde je potrebna pomoć.'],
  ['Bezbednost na prvom mestu', 'Izlazak sa staze i hitni pozivi stižu volonterima i organizatorima odmah, sa tačnom lokacijom.']
]

export default function AboutPage() {
  useDocumentTitle('O maratonu')
  const { info, loading } = useRace()
  if (loading) return <Loading />
  return (
    <>
      <div className="page-head"><div className="container"><h1>O maratonu</h1><p>{info.tagline}</p></div></div>
      <section className="section">
        <div className="container split split-wide" style={{ alignItems: 'start' }}>
          <div><div className="eyebrow">Naša priča</div><h2>{info.name}</h2></div>
          <div>{(info.about || '').split('\n\n').map((p) => <p key={p} className="lead">{p}</p>)}</div>
        </div>
      </section>
      <section className="section bg-mist">
        <div className="container">
          <div className="eyebrow">Šta nas izdvaja</div>
          <h2>Trka koja se vidi</h2>
          <div className="race-list">
            {PILLARS.map(([title, text], i) => (
              <div className="race-row" key={title}>
                <div className="race-km">0{i + 1}</div>
                <div><h3>{title}</h3><p>{text}</p></div>
                <span />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section-tight">
        <div className="container">
          <div className="eyebrow">Partneri</div>
          <Sponsors />
          <p style={{ marginTop: 40 }}><Link className="btn arrow" to="/register">Prijavi se</Link></p>
        </div>
      </section>
    </>
  )
}
