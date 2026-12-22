import type { Services, Session } from '../repositories'

const tokenKey = 'cotizaya.http.token'
const route = encodeURIComponent
async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = localStorage.getItem(tokenKey)
  if (token && !path.startsWith('/public/') && path !== '/auth/login') headers.Authorization = 'Bearer ' + token
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch('/api' + path, { method, headers, body: JSON.stringify(body) })
  if (response.status === 204) return undefined as T
  if (!response.ok) {
    if (response.status === 401 && headers.Authorization) {
      localStorage.removeItem(tokenKey)
      localStorage.removeItem('cotizaya.http.session')
      window.location.assign('/login')
    }
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message ?? 'No se pudo completar la operación.')
  }
  return response.json()
}
export const httpServices: Services = {
  auth: {
    async login(identity, password) {
      const { token, workshop, owner } = await request<Session & { token: string }>('/auth/login', 'POST', { identity, password })
      localStorage.setItem(tokenKey, token)
      return { workshop, owner }
    },
    async logout() {
      await request('/auth/logout', 'POST')
      localStorage.removeItem(tokenKey)
    },
  },
  orders: {
    list: () => request('/orders'),
    get: id => request('/orders/' + route(id)),
  },
  catalog: {
    list: () => request('/catalog'),
    add: p => request('/catalog', 'POST', p),
    updatePrice: (id, price) => request('/catalog/' + route(id), 'PATCH', { price }),
  },
  quotes: {
    propose: id => request('/orders/' + route(id) + '/propose', 'POST'),
    get: number => request('/quotes/' + route(number)),
    getByToken: token => request('/public/quotes/' + route(token)),
    saveLines: (number, lines) => request('/quotes/' + route(number) + '/lines', 'PUT', lines),
    send: number => request('/quotes/' + route(number) + '/send', 'POST'),
    respond: (token, answer) => request('/public/quotes/' + route(token) + '/respond', 'POST', { answer }),
    recent: (limit = 6) => request('/quotes?limit=' + limit),
    all: () => request('/quotes'),
    stats: () => request('/quotes/stats'),
  },
}
