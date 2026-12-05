export function parseUtc(value) {
  if (!value) return null
  if (value instanceof Date) return value
  const text = String(value)
  if (/Z$|[+-]\d\d:?\d\d$/.test(text)) return new Date(text)
  return new Date(text.replace(' ', 'T') + 'Z')
}

export const formatDate = (value, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => {
  const date = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : parseUtc(value)
  return date ? date.toLocaleDateString('sr-Latn-RS', opts) : ''
}

export const formatDateTime = (value) => {
  const date = parseUtc(value)
  return date
    ? date.toLocaleString('sr-Latn-RS', { day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : ''
}

export const formatClock = (value) => {
  const date = parseUtc(value)
  return date ? date.toLocaleTimeString('sr-Latn-RS', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''
}

export const formatNumber = (value, digits = 1) =>
  value === null || value === undefined || Number.isNaN(Number(value))
    ? '–'
    : Number(value).toLocaleString('sr-Latn-RS', { minimumFractionDigits: digits, maximumFractionDigits: digits })

export function formatPace(seconds) {
  if (!seconds || !Number.isFinite(seconds)) return '–'
  const total = Math.round(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '–'
  const total = Math.round(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function parseDuration(text) {
  const match = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(String(text).trim())
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null
}

export function haversine([lat1, lng1], [lat2, lng2]) {
  const rad = (d) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 2 * 6371008.8 * Math.asin(Math.sqrt(a))
}

export const timeAgo = (value) => {
  const date = parseUtc(value)
  if (!date) return ''
  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000))
  if (seconds < 60) return `pre ${seconds} s`
  if (seconds < 3600) return `pre ${Math.floor(seconds / 60)} min`
  return `pre ${Math.floor(seconds / 3600)} h`
}

export const ROLE_LABELS = { admin: 'Administrator', runner: 'Trkač', volunteer: 'Volonter' }
export const GENDER_LABELS = { M: 'Muški', Z: 'Ženski' }
export const RUNNER_STATUS = { registered: 'Prijavljen', confirmed: 'Potvrđen', started: 'Na stazi', finished: 'Završio', dnf: 'Odustao' }
export const EMERGENCY_STATUS = { sent: 'Poslat', claimed: 'Preuzet', closed: 'Zatvoren' }
export const EMERGENCY_TYPES = ['Povreda', 'Iscrpljenost ili dehidratacija', 'Problem sa disanjem ili srcem', 'Izgubljen sa staze', 'Drugo']
export const CONTACT_TOPICS = {
  general: 'Opšte pitanje',
  registration: 'Prijave i startni paketi',
  volunteering: 'Volontiranje',
  media: 'Mediji i saradnja',
  other: 'Ostalo'
}

export const formatKm = (value) => Number(value).toLocaleString('sr-Latn-RS', { maximumFractionDigits: 4 })
