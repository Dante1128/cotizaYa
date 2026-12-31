import {
  type Business,
  type Order,
  quoteTotal,
  round2,
  type DashboardStats,
  type Product,
  type Quote,
  type QuoteLine,
  type QuoteStatus,
  type QuoteSummary,
} from '@/models/types'
import type { Services } from '../repositories'
import { orders as sampleOrders, pastQuotes, products, proposalFor, wait } from './db'

const catalog: Product[] = products.map((p) => ({ ...p }))
const orders: Order[] = [...sampleOrders]
let business: Business = {
  name: 'Taller Don Mario', description: 'Trabajos a medida', phone: '', questions: 'medidas, material, cantidad, fecha de entrega',
  rules: '', depositPercent: 50, deliveryDays: 6, validDays: 7, agentEnabled: true, configured: true,
}
const quotes = new Map<string, Quote>()
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x))

const PAST_AVG_SECONDS = 210

const summaryOf = (q: Quote): QuoteSummary => ({
  number: q.number,
  customer: q.customer,
  subject: q.subject,
  total: quoteTotal(q.lines),
  status: q.status,
})

function allSummaries(): QuoteSummary[] {
  const mine = [...quotes.values()].filter((q) => q.status !== 'borrador').map(summaryOf)
  return [...mine, ...pastQuotes.map((p) => ({ ...p }))].sort((a, b) => b.number.localeCompare(a.number))
}

function mustGet(number: string): Quote {
  const q = quotes.get(number)
  if (!q) throw new Error(`No existe la cotización ${number}`)
  return q
}

export const mockServices: Services = {
  auth: {
    async login(identity, password) {
      await wait(400)
      if (!identity.trim() || !password.trim()) throw new Error('Escribe tu correo o celular y tu contraseña.')
      return { workshop: business.name, owner: 'Mario Quispe' }
    },
    async logout() {
      await wait(100)
    },
  },

  business: {
    async get() {
      await wait(100)
      return clone(business)
    },
    async draft() {
      await wait(900)
      return {
        name: 'Imprenta Sol', description: 'Banners, tarjetas y letreros', questions: 'medidas, cantidad, si ya tiene diseño, fecha de entrega', rules: '',
        products: [
          { name: 'Banner impreso', kind: 'material', unit: 'm²', price: 45 },
          { name: 'Tarjetas de presentación', kind: 'material', unit: 'ciento', price: 80 },
          { name: 'Diseño', kind: 'servicio', unit: 'servicio', price: null },
        ],
      }
    },
    async save(b, products) {
      await wait(200)
      business = { ...clone(b), configured: true }
      products.forEach((p, i) => catalog.push({ ...p, id: `p-${Date.now()}-${i}` }))
      return clone(business)
    },
  },

  orders: {
    async list() {
      await wait()
      return clone(orders)
    },
    async get(id) {
      await wait(150)
      const o = orders.find((x) => x.id === id)
      if (!o) throw new Error('No encontramos ese pedido.')
      return clone(o)
    },
    async create(customer, text) {
      await wait(200)
      const order: Order = {
        id: `o-${Date.now()}`, customer, title: text.slice(0, 80), summary: '1 mensaje', isNew: true, receivedLabel: 'Ahora',
        quoteNumber: `COT-${String(13 + orders.length).padStart(4, '0')}`,
        messages: [{ id: 'm1', time: 'Ahora', kind: 'text', text }],
      }
      orders.unshift(order)
      return clone(order)
    },
    async media() {
      throw new Error('La demo no tiene archivos.')
    },
  },

  quotes: {
    async propose(orderId) {
      await wait(300)
      const order = orders.find((o) => o.id === orderId)
      if (!order) throw new Error('No encontramos ese pedido.')
      const existing = quotes.get(order.quoteNumber)
      if (existing) return clone(existing)
      const q: Quote = {
        number: order.quoteNumber,
        orderId,
        customer: order.customer,
        status: 'borrador',
        issuedLabel: '20 de diciembre de 2026',
        validUntilLabel: '27 de diciembre de 2026',
        shareToken: `demo-${orderId}`,
        business: { name: business.name, description: business.description, phone: business.phone },
        ...(sampleOrders.some((o) => o.id === orderId)
          ? proposalFor(orderId)
          : { subject: order.title, lines: [], understood: [], depositPercent: business.depositPercent, deliveryDays: business.deliveryDays, buildSeconds: 1, message: 'La demo no usa IA. Agrega las partidas desde tu catálogo.' }),
      }
      quotes.set(q.number, q)
      return clone(q)
    },
    async get(number) {
      await wait(120)
      return clone(mustGet(number))
    },
    async getByToken(token) {
      await wait(150)
      const q = [...quotes.values()].find((x) => x.shareToken === token)
      if (!q) throw new Error('Este enlace ya no es válido.')
      return clone(q)
    },
    async saveLines(number, lines: QuoteLine[]) {
      const q = mustGet(number)
      q.lines = clone(lines)
      return clone(q)
    },
    async send(number) {
      await wait(500)
      const q = mustGet(number)
      for (const l of q.lines) {
        if (l.saveToCatalog && l.manualPrice && !catalog.some((p) => p.name === l.name)) {
          catalog.push({ id: `p-${catalog.length + 1}`, name: l.name, kind: l.kind, unit: l.unit, price: l.unitPrice })
        }
      }
      q.status = 'esperando'
      q.delivery = { state: 'manual' }
      return clone(q)
    },
    async respond(token, answer) {
      await wait(300)
      const q = [...quotes.values()].find((x) => x.shareToken === token)
      if (!q) throw new Error('Este enlace ya no es válido.')
      q.status = answer
      return clone(q)
    },
    async recent(limit = 6) {
      await wait()
      return allSummaries().slice(0, limit)
    },
    async all() {
      await wait()
      return allSummaries()
    },
    async stats(): Promise<DashboardStats> {
      await wait()
      const list = allSummaries()
      const count = (s: QuoteStatus) => list.filter((q) => q.status === s).length
      const accepted = count('aceptada')
      const rejected = count('rechazada')
      const mine = [...quotes.values()].filter((q) => q.status !== 'borrador')
      const seconds = pastQuotes.length * PAST_AVG_SECONDS + mine.reduce((s, q) => s + q.buildSeconds, 0)
      return {
        closedMoney: round2(list.filter((q) => q.status === 'aceptada').reduce((s, q) => s + q.total, 0)),
        closeRate: accepted + rejected ? Math.round((accepted / (accepted + rejected)) * 100) : 0,
        sent: list.length,
        avgMinutes: round2(Math.round((seconds / list.length / 60) * 10) / 10),
        accepted,
        waiting: count('esperando'),
        rejected,
      }
    },
  },

  catalog: {
    async list() {
      await wait(150)
      return clone(catalog)
    },
    async add(p) {
      await wait(200)
      const created: Product = { ...p, id: `p-${Date.now()}` }
      catalog.push(created)
      return clone(created)
    },
    async updatePrice(id, price) {
      await wait(150)
      const p = catalog.find((x) => x.id === id)
      if (!p) throw new Error('No existe el producto.')
      p.price = price
      return clone(p)
    },
    async remove(id) {
      const i = catalog.findIndex((p) => p.id === id)
      if (i >= 0) catalog.splice(i, 1)
    },
  },
}
