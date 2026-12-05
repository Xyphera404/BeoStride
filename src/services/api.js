import { PHP_BASE } from '../config.js'

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message)
    this.status = status
    this.fields = fields || {}
  }
}

let csrfToken = null
export const setCsrfToken = (token) => {
  csrfToken = token
}

export async function request(path, { method = 'GET', body, params } = {}) {
  const query = params
    ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString()
    : ''
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && csrfToken) headers['X-CSRF-Token'] = csrfToken
  let response
  try {
    response = await fetch(`${PHP_BASE}${path}${query}`, {
      method,
      credentials: 'include',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new ApiError('Server nije dostupan. Proverite internet vezu.', 0)
  }
  let payload = null
  try {
    payload = await response.json()
  } catch {
    throw new ApiError('Neočekivan odgovor servera.', response.status)
  }
  if (!response.ok || !payload.ok) {
    throw new ApiError(payload?.error?.message || 'Došlo je do greške.', response.status, payload?.error?.fields)
  }
  return payload.data
}

const crud = (path) => ({
  list: (params) => request(path, { params }),
  create: (body) => request(path, { method: 'POST', body }),
  update: (body) => request(path, { method: 'PUT', body }),
  remove: (id) => request(path, { method: 'DELETE', params: { id } })
})

const resource = (name) => ({
  list: () => request('/admin/race_info.php', { params: { resource: name } }),
  create: (body) => request('/admin/race_info.php', { method: 'POST', params: { resource: name }, body }),
  update: (body) => request('/admin/race_info.php', { method: 'PUT', params: { resource: name }, body }),
  remove: (id) => request('/admin/race_info.php', { method: 'DELETE', params: { resource: name, id } })
})

export const api = {
  session: () => request('/auth/session.php'),
  login: (body) => request('/auth/login.php', { method: 'POST', body }),
  register: (body) => request('/auth/register.php', { method: 'POST', body }),
  logout: () => request('/auth/logout.php', { method: 'POST' }),
  raceInfo: () => request('/race/info.php'),
  routes: () => request('/race/route.php'),
  posts: (params) => request('/race/posts.php', { params }),
  post: (slug) => request('/race/posts.php', { params: { slug } }),
  contact: (body) => request('/race/contact.php', { method: 'POST', body }),
  runnerStats: () => request('/runner/stats.php'),
  geofenceAlerts: (status) => request('/volunteer/off_route.php', { params: { status } }),
  ackAlert: (id) => request('/volunteer/off_route.php', { method: 'POST', body: { id } }),
  emergencies: (params) => request('/emergency/list.php', { params }),
  createEmergency: (body) => request('/emergency/create.php', { method: 'POST', body }),
  updateEmergency: (body) => request('/emergency/update.php', { method: 'POST', body }),
  admin: {
    stats: () => request('/admin/stats.php'),
    users: crud('/admin/users.php'),
    runners: crud('/admin/runners.php'),
    volunteers: crud('/admin/volunteers.php'),
    posts: crud('/admin/posts.php'),
    messages: {
      list: () => request('/admin/messages.php'),
      read: (id) => request('/admin/messages.php', { method: 'PATCH', body: { id } }),
      remove: (id) => request('/admin/messages.php', { method: 'DELETE', params: { id } })
    },
    info: {
      get: () => request('/admin/race_info.php', { params: { resource: 'info' } }),
      save: (body) => request('/admin/race_info.php', { method: 'PUT', params: { resource: 'info' }, body })
    },
    categories: resource('categories'),
    schedule: resource('schedule'),
    results: resource('results'),
    sponsors: resource('sponsors'),
    route: {
      create: (body) => request('/admin/route.php', { method: 'POST', body }),
      update: (body) => request('/admin/route.php', { method: 'PUT', body }),
      remove: (id) => request('/admin/route.php', { method: 'DELETE', params: { id } })
    }
  }
}
