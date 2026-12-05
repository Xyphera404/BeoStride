import { GPS_BASE, wsUrl } from '../config.js'
import { ApiError } from './api.js'

async function gpsRequest(path, { method = 'GET', body, params } = {}) {
  const query = params ? '?' + new URLSearchParams(params).toString() : ''
  let response
  try {
    response = await fetch(`${GPS_BASE}${path}${query}`, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new ApiError('GPS servis nije dostupan.', 0)
  }
  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }
  if (!response.ok) {
    const detail = payload?.detail
    const message = typeof detail === 'string' ? detail : detail?.message || 'GPS greška.'
    const error = new ApiError(message, response.status)
    error.code = detail?.code
    throw error
  }
  return payload
}

export const gpsApi = {
  latest: (params) => gpsRequest('/positions/latest', { params }),
  sendPosition: (body) => gpsRequest('/positions', { method: 'POST', body }),
  myStats: () => gpsRequest('/stats/me'),
  summary: () => gpsRequest('/stats/summary'),
  history: (userId, params) => gpsRequest(`/positions/history/${userId}`, { params }),
  alerts: () => gpsRequest('/geofence/alerts')
}

export class LiveSocket {
  constructor({ onMessage, onStatus }) {
    this.onMessage = onMessage
    this.onStatus = onStatus
    this.attempt = 0
    this.closed = false
    this.connect()
  }

  connect() {
    if (this.closed) return
    this.onStatus('connecting')
    const socket = new WebSocket(wsUrl())
    this.socket = socket
    socket.onopen = () => {
      this.attempt = 0
      this.onStatus('open')
      this.pingTimer = setInterval(() => socket.readyState === 1 && socket.send(JSON.stringify({ type: 'ping' })), 25000)
    }
    socket.onmessage = (event) => {
      try {
        this.onMessage(JSON.parse(event.data))
      } catch {
        return
      }
    }
    socket.onclose = () => {
      clearInterval(this.pingTimer)
      if (this.closed) return
      this.onStatus('reconnecting')
      const delay = Math.min(15000, 1000 * 2 ** this.attempt++)
      this.retryTimer = setTimeout(() => this.connect(), delay)
    }
    socket.onerror = () => socket.close()
  }

  close() {
    this.closed = true
    clearInterval(this.pingTimer)
    clearTimeout(this.retryTimer)
    this.socket?.close()
  }
}
