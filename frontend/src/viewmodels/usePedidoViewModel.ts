import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import { useAsync, useLoad } from './useAsync'
import type { Order } from '@/models/types'

export const aiSteps = [
  'Escuchar los audios',
  'Leer las fotos',
  'Entender el pedido',
  'Elegir productos de tu catálogo',
  'Poner precios desde tu catálogo (código, no IA)',
]

/** Pantalla "Pedido del cliente". */
export function usePedidoViewModel(orderId: string) {
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order | null>(null)
  const { loading, error } = useLoad(async () => setOrder(await services.orders.get(orderId)), [orderId])
  const startAnalysis = () => navigate(`/pedidos/${orderId}/analizando`)
  return { loading, error, order, startAnalysis }
}

/** Pantalla "La IA lee el pedido": avanza paso a paso y luego va a la propuesta. */
export function useAnalizandoViewModel(orderId: string) {
  const navigate = useNavigate()
  const { error, run } = useAsync()
  const [order, setOrder] = useState<Order | null>(null)
  const [doneSteps, setDoneSteps] = useState(0)
  const [finished, setFinished] = useState(false)
  const quoteNumber = useRef('')

  useEffect(() => {
    let alive = true
    let timer: ReturnType<typeof setInterval> | undefined
    run(async () => {
      const o = await services.orders.get(orderId)
      if (!alive) return
      setOrder(o)
      // El último paso se completa cuando llega la propuesta.
      timer = setInterval(() => setDoneSteps((n) => Math.min(n + 1, aiSteps.length - 1)), 900)
      try {
        const q = await services.quotes.propose(orderId)
        if (!alive) return
        quoteNumber.current = q.number
        setDoneSteps(aiSteps.length)
        setFinished(true)
      } finally {
        clearInterval(timer)
      }
    })
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [orderId, run])

  const viewProposal = () => navigate(`/cotizaciones/${quoteNumber.current}`)
  return { error, order, doneSteps, finished, viewProposal }
}
