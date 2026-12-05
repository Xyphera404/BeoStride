import { OSRM_URL } from '../config.js'

export async function routeThrough(waypoints, profile = 'foot') {
  if (waypoints.length < 2) throw new Error('Potrebne su najmanje dve tačke.')
  const coords = waypoints.map(([lat, lng]) => `${lng},${lat}`).join(';')
  const url = `${OSRM_URL}/route/v1/${profile}/${coords}?overview=full&geometries=geojson&steps=false`
  let response
  try {
    response = await fetch(url)
  } catch {
    throw new Error('OSRM servis nije dostupan.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || data?.code !== 'Ok' || !data.routes?.length) {
    throw new Error(data?.message || 'OSRM nije mogao da izračuna rutu.')
  }
  const route = data.routes[0]
  return { coordinates: route.geometry.coordinates, distanceKm: route.distance / 1000, durationSec: route.duration }
}
