import { Link } from 'react-router-dom'
import { useRace } from '../context/RaceContext.jsx'
import Logo from './Logo.jsx'

export default function Footer() {
  const { info, isDemo } = useRace()
  const socials = [
    ['Instagram', info.social_instagram],
    ['Facebook', info.social_facebook],
    ['YouTube', info.social_youtube]
  ].filter(([, url]) => url)

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="wordmark" style={{ marginBottom: 16 }}>
            <Logo />
            Beo<b>Stride</b>
          </div>
          <p>{info.name || 'BeoStride Beogradski maraton'}. {info.tagline}</p>
          {socials.length > 0 && (
            <div className="socials">
              {socials.map(([label, url]) => (
                <a key={label} href={url} target="_blank" rel="noopener noreferrer">{label}</a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h4>Trka</h4>
          <ul>
            <li><Link to="/about">O maratonu</Link></li>
            <li><Link to="/races">Trke i distance</Link></li>
            <li><Link to="/route">Ruta</Link></li>
            <li><Link to="/schedule">Satnica</Link></li>
          </ul>
        </div>
        <div>
          <h4>Učesnici</h4>
          <ul>
            <li><Link to="/register">Prijava za trku</Link></li>
            <li><Link to="/live">Praćenje uživo</Link></li>
            <li><Link to="/results">Rezultati</Link></li>
            <li><Link to="/news">Vesti</Link></li>
          </ul>
        </div>
        <div>
          <h4>Kontakt</h4>
          <ul>
            {info.contact_email && <li><a href={`mailto:${info.contact_email}`}>{info.contact_email}</a></li>}
            {info.contact_phone && <li>{info.contact_phone}</li>}
            {info.contact_address && <li>{info.contact_address}</li>}
            <li><Link to="/contact">Pošaljite poruku</Link></li>
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} BeoStride. Sva prava zadržana.{isDemo ? ' Prikazani podaci o trci su demonstracioni.' : ''}</span>
        <span>Razvijeno za HZS 9.0 · NullPointer</span>
      </div>
    </footer>
  )
}
