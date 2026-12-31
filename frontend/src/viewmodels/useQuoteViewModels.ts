import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import { useAsync, useLoad } from './useAsync'
import { bs } from '@/utils/format'
import { depositAmount, quoteTotal, totalByKind, type Quote } from '@/models/types'

/** wa.me exige el código de país; un celular boliviano de 8 dígitos lleva 591. */
const digits = (phone = '') => phone.replace(/\D/g, '').replace(/^(\d{8})$/, '591$1')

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
      shareUrl: quote ? `${location.origin}/c/${quote.shareToken}` : '',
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
  const d = base.quote?.delivery
  const byWhatsapp = !!d && d.state !== 'manual'
  const deliveryText = !d ? '' : {
    manual: 'Comparte el enlace con tu cliente.', accepted: 'WhatsApp recibió el PDF y lo está entregando.', sent: 'PDF enviado por WhatsApp.',
    delivered: 'PDF entregado por WhatsApp.', read: 'El cliente ya vio el PDF.', failed: `No se entregó. ${d.error ?? ''}`,
  }[d.state]
  return { ...base, byWhatsapp, deliveryText, failed: d?.state === 'failed' }
}

/** "Cotización aceptada": siguiente paso = pedir anticipo. */
export function useAceptadaViewModel(number: string) {
  const base = useQuoteBase(() => services.quotes.get(number), [number])
  const [phone, setPhone] = useState('')
  useLoad(async () => {
    if (base.quote) setPhone((await services.orders.get(base.quote.orderId)).phone ?? '')
  }, [base.quote?.orderId])
  const text = `Hola ${base.quote?.customer ?? ''}, para empezar necesitamos el anticipo de ${bs(base.deposit)}.`
  return { ...base, whatsappUrl: `https://wa.me/${phone}?text=${encodeURIComponent(text)}` }
}

/** Enlace público que abre el cliente. */
export function useClienteViewModel(token: string) {
  const base = useQuoteBase(() => services.quotes.getByToken(token), [token])
  const action = useAsync()

  async function respond(answer: 'aceptada' | 'rechazada') {
    const q = await action.run(() => services.quotes.respond(token, answer))
    if (q) base.setQuote(q)
  }
  const askChange = () =>
    window.open(
      `https://wa.me/${digits(base.quote?.business.phone)}?text=${encodeURIComponent(`Hola, quisiera pedir un cambio en la cotización ${base.quote?.number ?? ''}.`)}`,
      '_blank',
      'noopener',
    )
  return { ...base, busy: action.loading, error: base.error || action.error, respond, askChange }
}
