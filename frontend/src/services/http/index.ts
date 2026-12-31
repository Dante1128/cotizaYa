import type { Services } from '../repositories'

const KEY = 'cotizaya.session'
const OFFLINE = 'No hay conexión con el servidor. Revisa que el backend esté encendido.'

async function request(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const token = JSON.parse(localStorage.getItem(KEY) ?? 'null')?.token
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let res: Response
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new Error(OFFLINE)
  }
  if (res.ok) return res
  // La sesión venció: vuelve a pedir la contraseña.
  if (res.status === 401 && token && !path.startsWith('/auth/') && !path.startsWith('/public/')) {
    localStorage.removeItem(KEY)
    location.assign('/login')
  }
  const message = (await res.json().catch(() => null))?.message
  throw new Error(message ?? OFFLINE)
}
const json = async <T>(path: string, method?: string, body?: unknown): Promise<T> => (await request(path, method, body)).json()
const id = encodeURIComponent

export const httpServices: Services = {
  auth: {
    login: (identity, password) => json('/auth/login', 'POST', { identity, password }),
    logout: async () => { await request('/auth/logout', 'POST') },
  },
  business: {
    get: () => json('/business'),
    draft: (text, files) => json('/business/draft', 'POST', { text, files }),
    save: (business, products) => json('/business', 'PUT', { ...business, products }),
  },
  orders: {
    list: () => json('/orders'),
    get: (order) => json(`/orders/${id(order)}`),
    create: (customer, text) => json('/orders', 'POST', { customer, text }),
    media: async (message) => (await request(`/media/${id(message)}`)).blob(),
  },
  quotes: {
    propose: (order) => json(`/orders/${id(order)}/propose`, 'POST'),
    get: (number) => json(`/quotes/${id(number)}`),
    getByToken: (token) => json(`/public/quotes/${id(token)}`),
    saveLines: (number, lines) => json(`/quotes/${id(number)}/lines`, 'PUT', lines),
    send: (number) => json(`/quotes/${id(number)}/send`, 'POST'),
    respond: (token, answer) => json(`/public/quotes/${id(token)}/respond`, 'POST', { answer }),
    recent: (limit = 6) => json(`/quotes?limit=${limit}`),
    all: () => json('/quotes'),
    stats: () => json('/quotes/stats'),
  },
  catalog: {
    list: () => json('/catalog'),
    add: (p) => json('/catalog', 'POST', p),
    updatePrice: (product, price) => json(`/catalog/${id(product)}`, 'PATCH', { price }),
    remove: async (product) => { await request(`/catalog/${id(product)}`, 'DELETE') },
  },
}
