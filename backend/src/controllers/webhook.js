import { applyMediaNotes } from '../services/agent.js'
import { whatsappError } from '../services/whatsapp.js'
import { countLabel, createOrder, timeLabel } from '../models/orders.js'
import { getBusiness } from './business.js'

const FALLBACK = '¡Gracias por escribirnos! Recibimos tu mensaje y te respondemos en un momento.'
const NO_PRICE = 'El precio te lo confirmamos en la cotización. ¿Hay algún otro detalle del pedido que debamos saber?'
const MENTIONS_PRICE = /\b(bs|usd)\.?\s*\d|\$\s*\d|\d\s*(bs\b|bolivianos|dólares|usd\b)/i
const OTHER = { video: 'un video', sticker: 'un sticker', location: 'una ubicación', contacts: 'un contacto' }

function toMessage(m) {
  const base = { id: m.id, time: timeLabel(new Date(Number(m.timestamp) * 1000 || Date.now())), from: 'cliente' }
  const cap = value => typeof value === 'string' ? value.slice(0, 4000) : undefined
  if (m.type === 'text') return { ...base, kind: 'text', text: cap(m.text?.body) }
  if (m.type === 'image') return { ...base, kind: 'image', text: cap(m.image.caption), mediaId: m.image.id }
  if (m.type === 'document' && /^(application\/pdf|image\/(jpeg|png|webp))$/.test(m.document.mime_type)) {
    return { ...base, kind: 'image', text: cap(m.document.caption ?? m.document.filename), mediaId: m.document.id }
  }
  if (m.type === 'audio') return { ...base, kind: 'audio', mediaId: m.audio.id }
  if (m.type === 'button') return { ...base, kind: 'text', text: cap(m.button?.text) }
  if (m.type === 'reaction') return null
  return { ...base, kind: 'text', text: `[El cliente envió ${OTHER[m.type] ?? 'un archivo que no podemos leer'}]` }
}

export function webhookController(store, config, agent, whatsapp, waitMs = 6000) {
  const timers = new Map()
  const running = new Map()
  const lastOrder = phone => store.list('order').filter(o => o.phone === phone).at(-1)

  function schedule(phone, ms = waitMs) {
    clearTimeout(timers.get(phone))
    // Espera a que el cliente termine de escribir y atiende cada chat en orden.
    timers.set(phone, setTimeout(() => {
      timers.delete(phone)
      const job = (running.get(phone) ?? Promise.resolve()).then(() => attend(phone))
        .catch(error => console.error('Agente de WhatsApp:', error.message))
        .finally(() => { if (running.get(phone) === job) running.delete(phone) })
      running.set(phone, job)
    }, ms))
  }

  async function attend(phone) {
    const order = lastOrder(phone)
    if (!order?.needsReply) return
    for (const m of order.messages) {
      if (!m.mediaId || store.get('media', m.id)) continue
      try {
        store.put('media', m.id, await whatsapp.download(m.mediaId))
      } catch (error) {
        console.error('Archivo de WhatsApp:', error.message)
      }
    }
    const lastId = order.messages.at(-1).id
    const business = getBusiness(store, config)
    const quote = store.get('quote', order.quoteNumber)
    const quoteSent = Boolean(quote && quote.status !== 'borrador')
    let result = null
    if (business.agentEnabled) {
      try {
        result = await agent.reply({
          business, products: store.list('product'), messages: order.messages, media: id => store.get('media', id), quoteSent,
        })
      } catch (error) {
        console.error('IA:', error.message)
      }
    }
    const target = store.transaction(() => {
      const current = store.get('order', order.id)
      applyMediaNotes(current.messages, result?.mediaNotes)
      // Si llegó otro mensaje mientras pensaba, el siguiente turno responde a todo.
      if (current.messages.at(-1).id !== lastId) {
        store.put('order', current.id, current)
        return null
      }
      current.needsReply = false
      const title = typeof result?.title === 'string' && result.title.trim().slice(0, 200)
      if (quoteSent && result?.newRequest === true) {
        store.put('order', current.id, current)
        const next = createOrder(store, { customer: current.customer, phone, title: title || undefined, messages: current.messages })
        return store.put('order', next.id, { ...next, ready: result.ready === true })
      }
      if (title && !quoteSent) current.title = title
      if (!quoteSent) current.ready = result?.ready === true
      return store.put('order', current.id, current)
    })
    if (!target || !business.agentEnabled) return
    let text = typeof result?.reply === 'string' && result.reply.trim() || FALLBACK
    if (MENTIONS_PRICE.test(text)) text = NO_PRICE
    // No repite el aviso genérico si la IA sigue caída.
    if (text === FALLBACK && target.messages.some(m => m.text === FALLBACK)) return
    let id
    try {
      id = await whatsapp.sendText(phone, text)
    } catch (error) {
      console.error(whatsappError(error))
      return
    }
    store.transaction(() => {
      const current = store.get('order', target.id)
      const reply = { id: id ?? 'r-' + Date.now(), time: timeLabel(), from: 'negocio', kind: 'text', text }
      // Si llegó algo mientras se enviaba, conserva al final lo que falta responder.
      const at = current.messages.findIndex(m => m.id === lastId) + 1
      current.messages.splice(at, 0, reply)
      store.put('order', current.id, current)
    })
  }

  function ingest(value) {
    if (value?.metadata?.phone_number_id !== whatsapp.phoneId) return
    for (const s of value.statuses ?? []) {
      const link = store.get('delivery', s.id)
      const q = link && store.get('quote', link.number)
      if (!q || q.delivery?.state === 'read') continue
      const error = s.status === 'failed' ? whatsappError({ code: s.errors?.[0]?.code, message: s.errors?.[0]?.title }) : undefined
      store.put('quote', q.number, { ...q, delivery: { state: s.status, error } })
    }
    for (const m of value.messages ?? []) {
      // Meta reintenta los avisos: cada mensaje se guarda una sola vez.
      if (typeof m.id !== 'string' || !/^\d{6,20}$/.test(m.from) || store.get('seen', m.id)) continue
      const message = toMessage(m)
      if (!message) continue
      store.put('seen', m.id, true)
      const name = value.contacts?.find(c => c.wa_id === m.from)?.profile?.name?.trim().slice(0, 100)
      const order = lastOrder(m.from) ?? createOrder(store, { customer: name || '+' + m.from, phone: m.from })
      order.messages.push(message)
      store.put('order', order.id, { ...order, summary: countLabel(order.messages), needsReply: true })
      schedule(m.from)
    }
  }

  return {
    verify(req, res) {
      const ok = whatsapp.verifyToken && req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === whatsapp.verifyToken
      if (!ok) return res.sendStatus(403)
      res.type('text/plain').send(String(req.query['hub.challenge'] ?? ''))
    },
    receive(req, res) {
      if (!whatsapp.configured || !whatsapp.hasSecret) {
        console.error('Webhook rechazado: completa WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID y WHATSAPP_APP_SECRET en backend/.env.')
        return res.sendStatus(503)
      }
      if (!Buffer.isBuffer(req.body) || !whatsapp.validSignature(req.body, req.get('X-Hub-Signature-256'))) return res.sendStatus(401)
      const payload = JSON.parse(req.body.toString('utf8'))
      store.transaction(() => {
        for (const entry of payload.entry ?? []) for (const change of entry.changes ?? []) {
          if (change.field === 'messages') ingest(change.value)
        }
      })
      res.sendStatus(200)
    },
    /** Retoma los chats que quedaron sin respuesta al reiniciar. */
    resume() {
      const phones = new Set(store.list('order').filter(o => o.phone && o.needsReply).map(o => o.phone))
      for (const phone of phones) schedule(phone, 1000)
    },
  }
}
