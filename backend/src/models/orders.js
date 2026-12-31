import { randomUUID } from 'node:crypto'

const zone = () => process.env.TIMEZONE || 'America/La_Paz'
export const timeLabel = (date = new Date()) =>
  date.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: zone() })
export const dateLabel = date => date.toLocaleDateString('es-BO', { dateStyle: 'long', timeZone: zone() })

export const countLabel = messages => {
  const n = messages.filter(m => m.from !== 'negocio').length
  return n === 1 ? '1 mensaje' : n + ' mensajes'
}

/** Crea y guarda un pedido con el siguiente número. Usar dentro de una transacción. */
export function createOrder(store, { customer, phone, title = 'Pedido nuevo', messages = [] }) {
  const last = Math.max(0, ...store.list('order').map(o => Number(o.quoteNumber.slice(4)) || 0))
  const now = new Date()
  const id = randomUUID()
  return store.put('order', id, {
    id, customer, phone, title, messages, summary: countLabel(messages), isNew: true,
    receivedLabel: now.toLocaleDateString('es-BO', { day: 'numeric', month: 'short', timeZone: zone() }) + ', ' + timeLabel(now),
    quoteNumber: 'COT-' + String(last + 1).padStart(4, '0'),
  })
}
