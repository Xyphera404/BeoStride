import { CONNECTION } from '../pages/public/LivePage.jsx'

const PERMISSION = {
  unknown: ['', 'Dozvola nije tražena'],
  prompt: ['warn', 'Čeka se dozvola'],
  granted: ['ok', 'Dozvola odobrena'],
  denied: ['bad', 'Pristup lokaciji odbijen'],
  unavailable: ['bad', 'GPS nije dostupan']
}

function Status({ dot, children }) {
  if (dot === 'ok') return null
  return (
    <div className="status-line">
      <span className={`dot ${dot}`} />
      {children}
    </div>
  )
}

export default function TrackingPanel({ tracker, socketStatus }) {
  const { permission, tracking, fix, error, uplink, start, stop } = tracker
  const [pDot, pLabel] = PERMISSION[permission] || PERMISSION.unknown
  const [sDot, sLabel] = CONNECTION[socketStatus] || CONNECTION.connecting
  const gpsDot = tracking && fix?.usable ? 'ok' : tracking ? 'warn' : ''
  const gpsLabel = tracking ? (fix ? (fix.usable ? 'GPS aktivan' : 'Slab GPS signal') : 'Tražim GPS signal…') : 'Praćenje je isključeno'
  const uplinkDot = uplink.ok === false ? 'bad' : uplink.ok ? 'ok' : ''
  const uplinkLabel = uplink.ok === false ? 'Slanje nije uspelo' : 'Čekam prvu poziciju'
  return (
    <div>
      <button className={`btn ${tracking ? 'btn-outline' : ''}`} style={{ width: '100%' }} onClick={tracking ? stop : start}>
        {tracking ? 'Zaustavi praćenje' : 'Uključi praćenje'}
      </button>
      <div style={{ marginTop: 12 }} aria-live="polite">
        <Status dot={gpsDot}>{gpsLabel}</Status>
        <Status dot={pDot}>{pLabel}</Status>
        {fix && <Status dot="">Tačnost ±{Math.round(fix.accuracy)} m</Status>}
        {tracking && <Status dot={uplinkDot}>{uplinkLabel}</Status>}
        <Status dot={sDot}>{sLabel}</Status>
      </div>
      {error && <p className="notice notice-warn" style={{ marginTop: 12 }} role="alert">{error}</p>}
      {uplink.message && <p className="notice notice-error" role="alert">{uplink.message}</p>}
    </div>
  )
}
