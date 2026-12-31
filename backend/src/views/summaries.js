import { quoteTotal, round2 } from '../../../frontend/src/models/types.ts'

export const summary = q => ({
  number: q.number, customer: q.customer, subject: q.subject, total: quoteTotal(q.lines), status: q.status,
})
export function stats(quotes) {
  const accepted = quotes.filter(q => q.status === 'aceptada')
  const rejected = quotes.filter(q => q.status === 'rechazada').length
  const decided = accepted.length + rejected
  return {
    accepted: accepted.length, rejected, waiting: quotes.length - decided, sent: quotes.length,
    closedMoney: round2(accepted.reduce((sum, q) => sum + quoteTotal(q.lines), 0)),
    closeRate: decided ? Math.round(100 * accepted.length / decided) : 0,
    avgMinutes: quotes.length ? Math.round(quotes.reduce((sum, q) => sum + q.buildSeconds, 0) / quotes.length / 6) / 10 : 0,
  }
}

const contact = ({ name, description, phone }) => ({ name, description, phone })
export const present = ({ edited, messageCount, ...q }, business) => ({ ...q, business: contact(business) })
/** Lo que ve el cliente: solo la cotización, sin notas internas del negocio. */
export const presentPublic = (q, business) => ({
  number: q.number, customer: q.customer, subject: q.subject, status: q.status,
  lines: q.lines.map(({ id, name, kind, unit, qty, unitPrice }) => ({ id, name, kind, unit, qty, unitPrice, productId: null, note: '', origin: 'manual' })),
  issuedLabel: q.issuedLabel, validUntilLabel: q.validUntilLabel, depositPercent: q.depositPercent,
  deliveryDays: q.deliveryDays, shareToken: q.shareToken, orderId: '', understood: [], buildSeconds: 0, business: contact(business),
})
