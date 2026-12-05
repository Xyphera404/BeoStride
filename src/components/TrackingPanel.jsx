import { CONNECTION } from '../pages/public/LivePage.jsx'

const PERMISSION = {
  unknown: ['', 'Dozvola nije tražena'],
  prompt: ['warn', 'Čeka se dozvola'],
  granted: ['ok', 'Dozvola odobrena'],
  denied: ['bad', 'Pristup lokaciji odbijen'],
  unavailable: ['bad', 'GPS nije dostupan']
}

export default function TrackingPanel({ tracker, socketStatus }) {
  const { permission, tracking, fix, error, uplink, start, stop } = tracker
  const [pDot, pLabel] = PERMISSION[permission] || PERMISSION.unknown
  const [sDot, sLabel] = CONNECTION[socketStatus] || CONNECTION.connecting
  return (
    <div>
      <button className={`btn ${tracking ? 'btn-outline' : ''}`} style={{ width: '100%' }} onClick={tracking ? stop : start}>
        {tracking ? 'Zaustavi praćenje' : 'Uključi praćenje'}
      </button>
      <div style={{ marginTop: 12 }} aria-live="polite">
        <div className="status-line"><span className={`dot ${tracking && fix?.usable ? 'ok' : tracking ? 'warn' : ''}`} />{tracking ? (fix ? (fix.usable ? 'GPS aktivan' : 'Slab GPS signal') : 'Tražim GPS signal…') : 'Praćenje je isključeno'}</div>
        <div className="status-line"><span className={`dot ${pDot}`} />{pLabel}</div>
        {fix && <div className="status-line"><span className="dot" />Tačnost ±{Math.round(fix.accuracy)} m</div>}
        {tracking && <div className="status-line"><span className={`dot ${uplink.ok === false ? 'bad' : uplink.ok ? 'ok' : ''}`} />{uplink.ok === false ? 'Slanje nije uspelo' : uplink.ok ? `Poslato pozicija: ${uplink.sent}` : 'Čekam prvu poziciju'}</div>}
        <div className="status-line"><span className={`dot ${sDot}`} />{sLabel}</div>
      </div>
      {error && <p className="notice notice-warn" style={{ marginTop: 12 }} role="alert">{error}</p>}
      {uplink.message && <p className="notice notice-error" role="alert">{uplink.message}</p>}
    </div>
  )
}
