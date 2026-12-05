import { useRace } from '../context/RaceContext.jsx'

export default function Sponsors() {
  const { sponsors } = useRace()
  if (!sponsors.length) {
    return <div className="sponsor-empty">Partneri i sponzori biće objavljeni uskoro.</div>
  }
  return (
    <div className="sponsors">
      {sponsors.map((s) => {
        const inner = s.logo_url ? <img src={s.logo_url} alt={s.name} /> : s.name
        return s.url ? (
          <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name}>{inner}</a>
        ) : (
          <span key={s.id}>{inner}</span>
        )
      })}
    </div>
  )
}
