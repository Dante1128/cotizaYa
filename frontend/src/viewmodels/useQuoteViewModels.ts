import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import { useAsync, useLoad } from './useAsync'
import { depositAmount, quoteTotal, totalByKind, type Quote } from '@/models/types'

/** Base compartida: carga una cotización y expone totales derivados. */
function useQuoteBase(load: () => Promise<Quote>, deps: unknown[]) {
  const [quote, setQuote] = useState<Quote | null>(null)
  const { loading, error, run } = useLoad(async () => setQuote(await load()), deps)
  const totals = useMemo(() => {
    const lines = quote?.lines ?? []
    return {
      total: quoteTotal(lines),
      materials: totalByKind(lines, 'material'),
      servicesTotal: totalByKind(lines, 'servicio'),
      deposit: quote ? depositAmount(quote) : 0,
      shareUrl: quote ? `cotizaya.app/c/${quote.shareToken}` : '',
    }
  }, [quote])
  return { loading, error, run, quote, setQuote, ...totals }
}

/** Vista previa del PDF + envío por WhatsApp. */
export function usePdfViewModel(number: string) {
  const navigate = useNavigate()
  const base = useQuoteBase(() => services.quotes.get(number), [number])
  const [sending, setSending] = useState(false)

  async function send() {
    setSending(true)
    const ok = await base.run(async () => {
      await services.quotes.send(number)
      return true
    })
    setSending(false)
    if (ok) navigate(`/cotizaciones/${number}/enviada`)
  }
  const download = () => window.print()
  return { ...base, sending, send, download }
}

/** "Cotización enviada": línea de tiempo y enlace para el cliente. */
export function useEnviadaViewModel(number: string) {
  const base = useQuoteBase(() => services.quotes.get(number), [number])
  const manual = base.quote?.lines.find((l) => l.manualPrice)
  const timeline = [
    { time: '17:45', text: 'Llegó el pedido por WhatsApp' },
    { time: '17:46', text: `La IA propuso ${base.quote?.lines.length ?? 0} partidas` },
    ...(manual ? [{ time: '17:47', text: `Le pusiste precio a ${manual.name.replace(/ para .*/, '').toLowerCase()}` }] : []),
    { time: '17:47', text: 'Enviaste la cotización por WhatsApp' },
  ]
  return { ...base, timeline }
}

/** "Cotización aceptada": siguiente paso = pedir anticipo. */
export function useAceptadaViewModel(number: string) {
  const base = useQuoteBase(() => services.quotes.get(number), [number])
  const text = `Hola ${base.quote?.customer ?? ''}, para empezar necesito el anticipo de Bs ${base.deposit}.`
  return { ...base, whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}` }
}

/** Enlace público que abre el cliente. */
export function useClienteViewModel(token: string) {
  const navigate = useNavigate()
  const base = useQuoteBase(() => services.quotes.getByToken(token), [token])
  const action = useAsync()

  async function respond(answer: 'aceptada' | 'rechazada') {
    const q = await action.run(() => services.quotes.respond(token, answer))
    if (!q) return
    base.setQuote(q)
    if (answer === 'aceptada') navigate(`/cotizaciones/${q.number}/aceptada`)
  }
  const askChange = () =>
    window.open(
      `https://wa.me/?text=${encodeURIComponent('Hola maestro, quisiera pedir un cambio en la cotización.')}`,
      '_blank',
      'noopener',
    )
  return { ...base, busy: action.loading, error: base.error || action.error, respond, askChange }
}
