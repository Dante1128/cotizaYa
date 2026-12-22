import { randomBytes, randomUUID } from 'node:crypto'
import { amount, find, label, productFields, requireThat } from './validation.js'
import { summary, stats } from '../views/summaries.js'

const dateLabel = date => date.toLocaleDateString('es-BO', { dateStyle: 'long' })
const origins = ['calculo', 'foto', 'audio', 'supuesto', 'manual']

function catalogLine(product, qty, id, note, origin) {
  return { id, productId: product.id, name: product.name, unit: product.unit, kind: product.kind,
    qty: amount(qty, 'la cantidad', 0.01), unitPrice: product.price, note, origin }
}

export function quotesController(store, analyze) {
  const pending = new Map()
  const sent = () => store.list('quote').filter(q => q.status !== 'borrador').sort((a,b) => b.number.localeCompare(a.number))
  const persist = q => store.put('quote', q.number, q)
  const draft = number => {
    const q = find(store, 'quote', number)
    requireThat(q.status === 'borrador', 'La cotización ya fue enviada.', 409)
    return q
  }
  const publicQuote = token => {
    const q = store.publicQuote(token)
    requireThat(q, 'Este enlace no está disponible.', 404)
    return q
  }

  async function create(order) {
    const start = new Date()
    let lines = [], transcript, message
    try {
      const result = await analyze(order, store.list('product'))
      requireThat(Array.isArray(result.lines) && result.lines.length <= 200, 'Propuesta inválida.')
      lines = result.lines.map(({ productId, qty }) =>
        catalogLine(find(store, 'product', productId), qty, randomUUID(), 'Propuesta para revisar', 'calculo'))
      transcript = result.transcript
    } catch {
      message = 'La IA no pudo generar las partidas. Puedes agregarlas desde tu catálogo.'
    }
    return store.transaction(() => store.get('quote', order.quoteNumber) ?? persist({
      number: order.quoteNumber, orderId: order.id, customer: order.customer, furniture: order.title,
      lines, transcript, message, understood: [], status: 'borrador', issuedLabel: dateLabel(start),
      validUntilLabel: dateLabel(new Date(start.getTime() + 7 * 86400000)), depositPercent: 50,
      deliveryDays: Number(process.env.DELIVERY_DAYS ?? 6), buildSeconds: Math.round((Date.now() - start.getTime()) / 1000),
      shareToken: randomBytes(24).toString('base64url'),
    }))
  }
  return {
    async propose(req, res) {
      const order = find(store, 'order', req.params.id)
      const existing = store.get('quote', order.quoteNumber)
      if (existing) return res.json(existing)
      if (!pending.has(order.id)) pending.set(order.id, create(order).finally(() => pending.delete(order.id)))
      res.json(await pending.get(order.id))
    },
    list(req, res) {
      const limit = req.query.limit
      requireThat(limit === undefined || (typeof limit === 'string' && /^\d+$/.test(limit)), 'Límite inválido.')
      res.json(sent().slice(0, limit === undefined ? undefined : Number(limit)).map(summary))
    },
    stats: (req, res) => res.json(stats(sent())),
    get: (req, res) => res.json(find(store, 'quote', req.params.number)),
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
        if (q.lines.length) delete q.message
        return persist(q)
      }))
    },
    send(req, res) {
      res.json(store.transaction(() => {
        const q = find(store, 'quote', req.params.number)
        if (q.status === 'esperando') return q
        requireThat(q.status === 'borrador' && q.lines.length, 'Solo puedes enviar un borrador con partidas.', 409)
        const names = new Set(store.list('product').map(p => p.name.toLowerCase()))
        for (const line of q.lines) {
          if (!line.manualPrice || !line.saveToCatalog || names.has(line.name.toLowerCase())) continue
          const id = randomUUID()
          store.put('product', id, { id, name: line.name, kind: line.kind, unit: line.unit, price: line.unitPrice })
          names.add(line.name.toLowerCase())
        }
        return persist({ ...q, status: 'esperando' })
      }))
    },
    publicGet: (req, res) => res.json(publicQuote(req.params.token)),
    respond(req, res) {
      res.json(store.transaction(() => {
        const q = publicQuote(req.params.token)
        const answer = req.body?.answer
        requireThat(['aceptada', 'rechazada'].includes(answer), 'Respuesta inválida.')
        requireThat(q.status === 'esperando', 'Esta cotización ya tiene respuesta.', 409)
        return persist({ ...q, status: answer })
      }))
    },
  }
}
