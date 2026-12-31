import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import { useAsync, useLoad } from './useAsync'
import {
  round2,
  depositAmount,
  lineSubtotal,
  quoteTotal,
  totalByKind,
  type Product,
  type Quote,
  type QuoteLine,
} from '@/models/types'

const parse = (v: string) => {
  const n = parseFloat(v.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? round2(n) : 0
}

/** Pantalla "Partidas propuestas": el dueño revisa y edita lo que propuso la IA. */
export function usePropuestaViewModel(number: string) {
  const navigate = useNavigate()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [catalog, setCatalog] = useState<Product[]>([])
  const [pickId, setPickId] = useState('')
  const load = useLoad(async () => {
    const [q, c] = await Promise.all([services.quotes.get(number), services.catalog.list()])
    setQuote(q)
    setCatalog(c)
  }, [number])
  const saving = useAsync()

  const lines = quote?.lines ?? []
  const totals = useMemo(
    () => ({
      total: quoteTotal(lines),
      materials: totalByKind(lines, 'material'),
      servicesTotal: totalByKind(lines, 'servicio'),
      deposit: quote ? depositAmount(quote) : 0,
    }),
    [lines, quote],
  )
  const unpriced = lines.filter((l) => !(l.unitPrice > 0)).length
  const addable = catalog.filter((p) => !lines.some((l) => l.productId === p.id))

  const patchLine = (id: string, patch: Partial<QuoteLine>) =>
    setQuote((q) => q && { ...q, lines: q.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)) })

  const setQty = (id: string, v: string) => patchLine(id, { qty: parse(v) })
  /** Cambiar el precio de un producto del catálogo lo vuelve un precio manual solo para esta cotización. */
  function setPrice(id: string, v: string) {
    const line = lines.find((l) => l.id === id)
    const unitPrice = parse(v)
    if (!line || line.unitPrice === unitPrice) return
    patchLine(id, line.productId ? { unitPrice, productId: null, manualPrice: true, saveToCatalog: false, origin: 'manual' } : { unitPrice })
  }
  const setSaveToCatalog = (id: string, v: boolean) => patchLine(id, { saveToCatalog: v })
  const removeLine = (id: string) => setQuote((q) => q && { ...q, lines: q.lines.filter((l) => l.id !== id) })

  function addFromCatalog() {
    const p = catalog.find((x) => x.id === pickId)
    if (!p) return
    const line: QuoteLine = {
      id: `l-${Date.now()}`, productId: p.id, name: p.name, note: 'Agregado por ti', origin: 'manual',
      kind: p.kind, qty: 1, unit: p.unit, unitPrice: p.price,
    }
    setQuote((q) => q && { ...q, lines: [...q.lines, line] })
    setPickId('')
  }

  async function goPdf() {
    if (!quote) return
    const ok = await saving.run(async () => {
      await services.quotes.saveLines(number, quote.lines)
      return true
    })
    if (ok) navigate(`/cotizaciones/${number}/pdf`)
  }

  return {
    loading: load.loading || saving.loading,
    error: load.error || saving.error,
    quote, lines, unpriced, ...totals, addable, pickId, setPickId, subtotal: lineSubtotal,
    setQty, setPrice, setSaveToCatalog, removeLine, addFromCatalog, goPdf,
  }
}
