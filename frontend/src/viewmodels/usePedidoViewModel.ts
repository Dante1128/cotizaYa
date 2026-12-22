import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import { useAsync, useLoad } from './useAsync'
import type { Order } from '@/models/types'

export const aiSteps = [
  'Transcribir el audio (Amazon Transcribe)',
  'Leer la foto (Amazon Bedrock)',
  'Entender el pedido (Amazon Bedrock)',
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
      const proposal = services.quotes.propose(orderId)
      let step = 0
      timer = setInterval(async () => {
        if (step < aiSteps.length) {
          step++
          setDoneSteps(step)
          return
        }
        clearInterval(timer)
        const q = await proposal
        if (!alive) return
        quoteNumber.current = q.number
        setFinished(true)
      }, 700)
    })
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [orderId, run])

  const viewProposal = () => navigate(`/cotizaciones/${quoteNumber.current}`)
  return { error, order, doneSteps, finished, viewProposal }
}
