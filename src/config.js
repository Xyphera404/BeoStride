export const PHP_BASE = import.meta.env.VITE_PHP_API_URL || '/api'
export const GPS_BASE = import.meta.env.VITE_GPS_API_URL || '/gps'
export const OSRM_URL = import.meta.env.VITE_OSRM_URL || 'https://router.project-osrm.org'
export const TILE_URL = import.meta.env.VITE_OSM_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
export const BELGRADE = [44.8125, 20.4612]

export function wsUrl() {
  const base = GPS_BASE.startsWith('http') ? GPS_BASE : `${window.location.origin}${GPS_BASE}`
  return `${base.replace(/^http/, 'ws')}/ws`
}
