import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { BELGRADE, TILE_ATTRIBUTION, TILE_URL } from '../config.js'
import { haversine } from '../utils/format.js'

const iconCache = {}

function pinIcon(type, text = '', extra = '') {
  const key = `${type}|${text}|${extra}`
  if (!iconCache[key]) {
    const sizes = { runner: 26, volunteer: 24, self: 30, emergency: 32, flag: 20, km: 22 }
    const size = sizes[type] || 24
    iconCache[key] = L.divIcon({
      className: '',
      html: `<div class="pin pin-${type} ${extra}"><span>${text}</span></div>`,
      iconSize: type === 'flag' ? [92, 22] : [size, size],
      iconAnchor: type === 'flag' ? [46, 11] : [size / 2, size / 2]
    })
  }
  return iconCache[key]
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function routeLatLngs(route) {
  const geometry = route?.geojson?.features?.[0]?.geometry
  return geometry?.coordinates?.map(([lng, lat]) => [lat, lng]) || []
}

function pointAtKm(latlngs, km) {
  let travelled = 0
  for (let i = 1; i < latlngs.length; i++) {
    const seg = haversine(latlngs[i - 1], latlngs[i])
    if (travelled + seg >= km * 1000) {
      const t = (km * 1000 - travelled) / seg
      return [latlngs[i - 1][0] + (latlngs[i][0] - latlngs[i - 1][0]) * t, latlngs[i - 1][1] + (latlngs[i][1] - latlngs[i - 1][1]) * t]
    }
    travelled += seg
  }
  return null
}

function Controller({ bounds, follow, self, fitSignal }) {
  const map = useMap()
  const fitted = useRef(false)

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 150)
    return () => clearTimeout(timer)
  }, [map])

  useEffect(() => {
    if (bounds && (!fitted.current || fitSignal)) {
      map.fitBounds(bounds, { padding: [30, 30] })
      fitted.current = true
    }
  }, [map, bounds, fitSignal])

  useEffect(() => {
    if (follow && self) map.setView([self.lat, self.lng], Math.max(map.getZoom(), 16), { animate: true })
  }, [map, follow, self])

  return null
}

export default function LiveMap({
  route,
  markers = [],
  self = null,
  showKm = true,
  toolbar = true,
  height,
  label = 'Interaktivna mapa rute',
  sections = false,
  highlightSection = null,
  emptyNote
}) {
  const latlngs = useMemo(() => routeLatLngs(route), [route])
  const bounds = useMemo(() => (latlngs.length ? L.latLngBounds(latlngs) : null), [latlngs])
  const [follow, setFollow] = useState(false)
  const [fitSignal, setFitSignal] = useState(0)

  const kmMarkers = useMemo(() => {
    if (!showKm || !latlngs.length || !route) return []
    const out = []
    for (let km = 5; km < route.distance_km; km += 5) {
      const point = pointAtKm(latlngs, km)
      if (point) out.push({ km, point })
    }
    return out
  }, [latlngs, route, showKm])

  const sectionLines = useMemo(() => {
    if (!sections || !route?.sections?.length || !latlngs.length) return []
    const total = route.distance_km
    return route.sections.map((s, i) => {
      const from = Math.floor((s.start_km / total) * (latlngs.length - 1))
      const to = Math.ceil((s.end_km / total) * (latlngs.length - 1))
      return { id: s.id, name: s.name, i, points: latlngs.slice(from, to + 1) }
    })
  }, [sections, route, latlngs])

  return (
    <div className="map-box" style={height ? { height } : { height: '100%' }}>
      <MapContainer center={BELGRADE} zoom={12} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }} aria-label={label}>
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
        <Controller bounds={bounds} follow={follow} self={self} fitSignal={fitSignal} />
        {latlngs.length > 0 && (
          <>
            <Polyline positions={latlngs} pathOptions={{ color: '#060e20', weight: 9, opacity: 0.9 }} />
            <Polyline positions={latlngs} pathOptions={{ color: '#1f5bff', weight: 5 }} />
          </>
        )}
        {sectionLines.map((s) => (
          <Polyline
            key={s.id}
            positions={s.points}
            pathOptions={{ color: highlightSection === s.id ? '#d4f34a' : s.i % 2 ? '#3d74ff' : '#1f5bff', weight: highlightSection === s.id ? 8 : 5 }}
          >
            <Popup>
              <div className="popup-title">{s.name}</div>
            </Popup>
          </Polyline>
        ))}
        {latlngs.length > 0 && (
          <Marker position={latlngs[0]} icon={pinIcon('flag', 'START / CILJ')}>
            <Popup>
              <div className="popup-title">Start i cilj</div>
              {route.name}
            </Popup>
          </Marker>
        )}
        {kmMarkers.map(({ km, point }) => (
          <Marker key={km} position={point} icon={pinIcon('km', km)} interactive={false} />
        ))}
        {markers.map((m) => (
          <Marker
            key={m.id}
            position={[m.lat, m.lng]}
            icon={m.type === 'emergency' ? pinIcon('emergency', '!') : m.type === 'runner' ? pinIcon('runner', escapeHtml(m.text ?? ''), m.off ? 'off' : '') : pinIcon(m.type, '')}
            zIndexOffset={m.type === 'emergency' ? 1000 : m.off ? 500 : 0}
          >
            <Popup>
              <div className="popup-title">{m.title}</div>
              {m.lines?.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </Popup>
          </Marker>
        ))}
        {self && (
          <>
            {self.accuracy ? <Circle center={[self.lat, self.lng]} radius={self.accuracy} pathOptions={{ color: '#1f5bff', weight: 1, fillOpacity: 0.12 }} /> : null}
            <Marker position={[self.lat, self.lng]} icon={pinIcon('self', 'VI')} zIndexOffset={900}>
              <Popup>
                <div className="popup-title">Vaša lokacija</div>
                {self.accuracy ? `Tačnost ±${Math.round(self.accuracy)} m` : null}
              </Popup>
            </Marker>
          </>
        )}
      </MapContainer>
      {toolbar && (
        <div className="map-toolbar">
          <button type="button" onClick={() => setFitSignal((n) => n + 1)}>Cela ruta</button>
          {self && (
            <button type="button" aria-pressed={follow} onClick={() => setFollow((f) => !f)}>
              {follow ? 'Pratim vas' : 'Prati me'}
            </button>
          )}
        </div>
      )}
      {!latlngs.length && emptyNote && <div className="state" style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,.85)', zIndex: 600 }}>{emptyNote}</div>}
    </div>
  )
}

export function MapLegend({ items }) {
  const swatch = { runner: 'pin-runner', off: 'pin-runner off', volunteer: 'pin-volunteer', emergency: 'pin-emergency', self: 'pin-self' }
  return (
    <ul className="legend">
      {items.map(([type, label]) => (
        <li key={type}>
          <span className={`pin ${swatch[type]}`} style={{ position: 'relative', width: 18, height: 18, fontSize: 10 }}>{type === 'emergency' ? '!' : ''}</span>
          {label}
        </li>
      ))}
    </ul>
  )
}

export function toMarkers(positions, { hideRunners = false } = {}) {
  return positions
    .filter((p) => !p.is_self && !(hideRunners && p.role === 'runner'))
    .map((p) => {
      if (p.role === 'runner') {
        return {
          id: p.key,
          type: 'runner',
          lat: p.lat,
          lng: p.lng,
          off: p.off_route,
          text: p.bib ?? '',
          title: p.name ? `${p.name} (#${p.bib ?? '–'})` : `Trkač #${p.bib ?? '–'}`,
          lines: [p.off_route ? 'Van zvanične rute' : null, p.route_km != null ? `${p.route_km.toFixed(1).replace('.', ',')} km na ruti` : null, p.speed != null ? `${(p.speed * 3.6).toFixed(1).replace('.', ',')} km/h` : null].filter(Boolean)
        }
      }
      return {
        id: p.key,
        type: 'volunteer',
        lat: p.lat,
        lng: p.lng,
        title: p.name ? `Volonter: ${p.name}` : 'Volonter',
        lines: [p.section ? `Deonica: ${p.section}` : null, p.phone || null].filter(Boolean)
      }
    })
}
