import { randomBytes, randomUUID } from 'node:crypto'
import { amount, find, label, productFields, requireThat } from './validation.js'
import { summary, stats, present, presentPublic } from '../views/summaries.js'
import { dateLabel } from '../models/orders.js'
import { applyMediaNotes } from '../services/agent.js'
import { quotePdf } from '../services/pdf.js'
import { whatsappError } from '../services/whatsapp.js'
import { getBusiness } from './business.js'
const origins = ['calculo', 'foto', 'audio', 'supuesto', 'manual']

function catalogLine(product, qty, id, note, origin) {
  return { id, productId: product.id, name: product.name, unit: product.unit, kind: product.kind,
    qty: amount(qty, 'la cantidad', 0.01), unitPrice: product.price, note, origin }
}

/** Partida propuesta por la IA. Sin producto del catálogo, el precio queda pendiente. */
function proposedLine(store, line) {
  const qty = Math.min(1000000, Math.max(0.01, Math.round(Number(line?.qty) * 100) / 100 || 1))
  const text = (value, fallback, max = 200) => typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : fallback
  const note = text(line?.note, 'Propuesta para revisar', 1000)
  const origin = origins.includes(line?.origin) ? line.origin : 'calculo'
  const product = line?.productId && store.get('product', line.productId)
  if (product) return catalogLine(product, qty, randomUUID(), note, origin)
  const name = text(line?.name)
  if (!name) return null
  return { id: randomUUID(), productId: null, name, kind: line.kind === 'servicio' ? 'servicio' : 'material',
    unit: text(line.unit, 'unidad', 50), qty, unitPrice: 0, note, origin: 'manual', manualPrice: true, saveToCatalog: true }
}

export function quotesController(store, config, agent, whatsapp) {
  const pending = new Map()
  const sending = new Set()
  const show = q => present(q, getBusiness(store, config))
  const sent = () => store.list('quote').filter(q => q.status !== 'borrador').sort((a,b) => b.number.localeCompare(a.number))
  const persist = q => store.put('quote', q.number, q)
  const draft = number => {
    const q = find(store, 'quote', number)
    requireThat(q.status === 'borrador' && !sending.has(number), 'La cotización ya fue enviada.', 409)
    return q
  }
  const publicQuote = token => {
    const q = store.publicQuote(token)
    requireThat(q, 'Este enlace no está disponible.', 404)
    return q
  }

  // Un borrador sin cambios del dueño se rehace si el cliente escribió algo más.
  const current = order => {
    const q = store.get('quote', order.quoteNumber)
    const stale = q?.status === 'borrador' && !q.edited && !sending.has(q.number) &&
      (q.message || q.messageCount !== order.messages.length)
    return stale ? null : q
  }

  async function create(order) {
    const start = new Date()
    const business = getBusiness(store, config)
    let result = {}, lines = [], message
    try {
      result = await agent.propose({ business, products: store.list('product'), messages: order.messages, media: id => store.get('media', id) })
      requireThat(Array.isArray(result.lines) && result.lines.length <= 200, 'Propuesta inválida.')
      lines = result.lines.map(line => proposedLine(store, line)).filter(Boolean)
    } catch (error) {
      console.error('Propuesta con IA:', error.message)
      result = {}
      message = 'La IA no pudo generar las partidas. Puedes agregarlas desde tu catálogo.'
    }
    return store.transaction(() => {
      const latest = store.get('order', order.id)
      const existing = current(latest)
      if (existing) return existing
      applyMediaNotes(latest.messages, result.mediaNotes)
      store.put('order', order.id, latest)
      const previous = store.get('quote', order.quoteNumber)
      const understood = (Array.isArray(result.understood) ? result.understood : []).slice(0, 30)
        .filter(u => typeof u?.label === 'string' && typeof u.value === 'string')
        .map(u => ({ label: u.label, value: u.value, source: ['foto', 'audio'].includes(u.source) ? u.source : 'mensaje' }))
      return persist({
        number: order.quoteNumber, orderId: order.id, customer: order.customer,
        subject: typeof result.title === 'string' && result.title.trim().slice(0, 200) || order.title,
        lines, message, understood, status: 'borrador', messageCount: order.messages.length,
        transcript: latest.messages.filter(m => m.kind === 'audio' && m.text).map(m => m.text).join('\n') || undefined,
        issuedLabel: dateLabel(start), validUntilLabel: dateLabel(new Date(start.getTime() + business.validDays * 86400000)),
        depositPercent: business.depositPercent, deliveryDays: business.deliveryDays,
        buildSeconds: Math.round((Date.now() - start.getTime()) / 1000),
        shareToken: previous?.shareToken ?? randomBytes(24).toString('base64url'),
      })
    })
  }
  return {
    async propose(req, res) {
      const order = find(store, 'order', req.params.id)
      const existing = current(order)
      if (existing) return res.json(show(existing))
      if (!pending.has(order.id)) pending.set(order.id, create(order).finally(() => pending.delete(order.id)))
      res.json(show(await pending.get(order.id)))
    },
    list(req, res) {
      const limit = req.query.limit
      requireThat(limit === undefined || (typeof limit === 'string' && /^\d+$/.test(limit)), 'Límite inválido.')
      res.json(sent().slice(0, limit === undefined ? undefined : Number(limit)).map(summary))
    },
    stats: (req, res) => res.json(stats(sent())),
    get: (req, res) => res.json(show(find(store, 'quote', req.params.number))),
    save(req, res) {
      res.json(store.transaction(() => {
        const q = draft(req.params.number)
        requireThat(Array.isArray(req.body) && req.body.length <= 200, 'Revisa la lista de partidas.')
        const ids = new Set()
        q.lines = req.body.map(line => {
          const id = label(line?.id, 'identificador')
          requireThat(!ids.has(id) && origins.includes(line.origin), 'Partida duplicada o de origen inválido.')
          ids.add(id)
          requireThat(typeof line.note === 'string' && line.note.length <= 1000, 'Nota inválida.')
          if (line.productId !== null) return catalogLine(find(store, 'product', label(line.productId, 'producto')),
            line.qty, id, line.note, line.origin)
          requireThat(line.manualPrice === true, 'Indica el precio manual.')
          const { name, kind, unit, price } = productFields({ ...line, price: line.unitPrice })
          return { id, productId: null, name, kind, unit, unitPrice: price, qty: amount(line.qty, 'la cantidad', 0.01),
            note: line.note, origin: 'manual', manualPrice: true, saveToCatalog: line.saveToCatalog === true }
        })
        delete q.message
        q.edited = true
        return show(persist(q))
      }))
    },
    async send(req, res) {
      const q = find(store, 'quote', req.params.number)
      if (q.status === 'esperando') return res.json(show(q))
      requireThat(q.status === 'borrador' && q.lines.length, 'Solo puedes enviar un borrador con partidas.', 409)
      const unpriced = q.lines.find(l => l.manualPrice && !(l.unitPrice > 0))
      requireThat(!unpriced, 'Ponle precio a «' + unpriced?.name + '» antes de enviar.', 409)
      requireThat(!sending.has(q.number), 'La cotización ya se está enviando.', 409)
      sending.add(q.number)
      try {
        const phone = store.get('order', q.orderId)?.phone
        let messageId
        if (phone && whatsapp.configured) {
          const business = getBusiness(store, config)
          const link = config.publicUrl && `\nPuede aceptarla aquí: ${config.publicUrl}/c/${q.shareToken}`
          try {
            messageId = await whatsapp.sendPdf(phone, await quotePdf(q, business), q.number + '.pdf',
              `Hola, ${q.customer}. Esta es su cotización de ${business.name}: ${q.subject}.${link || ''}`.slice(0, 1024))
          } catch (error) {
            requireThat(false, whatsappError(error), 502)
          }
        }
        res.json(show(store.transaction(() => {
          const names = new Set(store.list('product').map(p => p.name.toLowerCase()))
          for (const line of q.lines) {
            if (!line.manualPrice || !line.saveToCatalog || names.has(line.name.toLowerCase())) continue
            const id = randomUUID()
            store.put('product', id, { id, name: line.name, kind: line.kind, unit: line.unit, price: line.unitPrice })
            names.add(line.name.toLowerCase())
          }
          const order = store.get('order', q.orderId)
          if (order) store.put('order', order.id, { ...order, isNew: false })
          if (messageId) store.put('delivery', messageId, { number: q.number })
          return persist({ ...q, status: 'esperando', delivery: { state: messageId ? 'accepted' : 'manual' } })
        })))
      } finally {
        sending.delete(q.number)
      }
    },
    async pdf(req, res) {
      const q = find(store, 'quote', req.params.number)
      res.type('application/pdf').send(await quotePdf(q, getBusiness(store, config)))
    },
    publicGet: (req, res) => res.json(presentPublic(publicQuote(req.params.token), getBusiness(store, config))),
    respond(req, res) {
      res.json(store.transaction(() => {
        const q = publicQuote(req.params.token)
        const answer = req.body?.answer
        requireThat(['aceptada', 'rechazada'].includes(answer), 'Respuesta inválida.')
        requireThat(q.status === 'esperando', 'Esta cotización ya tiene respuesta.', 409)
        return presentPublic(persist({ ...q, status: answer }), getBusiness(store, config))
      }))
    },
  }
}
