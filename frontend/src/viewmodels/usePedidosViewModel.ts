import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import { useAsync, useLoad } from './useAsync'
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

  const navigate = useNavigate()
  const [form, setForm] = useState<{ customer: string; text: string } | null>(null)
  const creating = useAsync()
  async function create() {
    if (!form) return
    const order = await creating.run(() => services.orders.create(form.customer, form.text))
    if (order) navigate(`/pedidos/${order.id}`)
  }

  const fresh = orders.filter((o) => o.isNew)
  const n = fresh.length
  const greeting = n
    ? `Tienes ${n} ${n === 1 ? 'pedido nuevo' : 'pedidos nuevos'} por cotizar.`
    : 'No tienes pedidos nuevos por cotizar.'
  const ownerFirstName = session?.owner.split(' ')[0] ?? ''

  return { loading, error: error || creating.error, creating: creating.loading, form, setForm, create, orders: fresh, recent, ownerFirstName, greeting }
}
