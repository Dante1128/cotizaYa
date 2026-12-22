import { useState } from 'react'
import { services } from '@/services'
import { useLoad } from './useAsync'
import { useSession } from './useSession'
import type { Order, QuoteSummary } from '@/models/types'

export function usePedidosViewModel() {
  const { session } = useSession()
  const [orders, setOrders] = useState<Order[]>([])
  const [recent, setRecent] = useState<QuoteSummary[]>([])

  const { loading, error } = useLoad(async () => {
    const [o, r] = await Promise.all([services.orders.list(), services.quotes.recent(6)])
    setOrders(o)
    setRecent(r)
  }, [])

  const n = orders.filter((o) => o.isNew).length
  const greeting = n
    ? `Tienes ${n} ${n === 1 ? 'pedido nuevo' : 'pedidos nuevos'} por cotizar.`
    : 'No tienes pedidos nuevos por cotizar.'
  const ownerFirstName = session?.owner.split(' ')[0] ?? ''

  return { loading, error, orders, recent, ownerFirstName, greeting }
}
