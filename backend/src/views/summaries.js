import { quoteTotal, round2 } from '../../../frontend/src/models/types.ts'

export const summary = q => ({
  number: q.number, customer: q.customer, furniture: q.furniture, total: quoteTotal(q.lines), status: q.status,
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
