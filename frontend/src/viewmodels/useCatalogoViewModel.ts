import { useState } from 'react'
import { services } from '@/services'
import { useAsync, useLoad } from './useAsync'
import type { Product, ProductKind } from '@/models/types'

export const unitOptions = ['unidad', 'm²', 'metro', 'ciento', 'millar', 'docena', 'par', 'juego', 'hora', 'día', 'servicio', 'viaje']

const parse = (v: string) => parseFloat(v.replace(',', '.'))

export function useCatalogoViewModel() {
  const [products, setProducts] = useState<Product[]>([])
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<{ name: string; kind: ProductKind; unit: string; price: string }>({
    name: '', kind: 'material', unit: 'unidad', price: '',
  })
  const [formError, setFormError] = useState('')
  const load = useLoad(async () => setProducts(await services.catalog.list()), [])
  const action = useAsync()

  const q = query.trim().toLowerCase()
  const filtered = q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products

  async function changePrice(id: string, value: string) {
    const n = parse(value)
    if (!Number.isFinite(n) || n < 0) return
    const updated = await action.run(() => services.catalog.updatePrice(id, n))
    if (updated) setProducts((ps) => ps.map((p) => (p.id === id ? updated : p)))
  }

  async function remove(id: string) {
    const ok = await action.run(() => services.catalog.remove(id).then(() => true))
    if (ok) setProducts((ps) => ps.filter((p) => p.id !== id))
  }

  async function add() {
    const price = parse(form.price)
    if (!form.name.trim()) return setFormError('Escribe el nombre del producto.')
    if (!Number.isFinite(price) || price < 0) return setFormError('Escribe un precio válido.')
    setFormError('')
    const created = await action.run(() => services.catalog.add({ name: form.name.trim(), kind: form.kind, unit: form.unit, price }))
    if (created) {
      setProducts((ps) => [...ps, created])
      setForm((f) => ({ ...f, name: '', price: '' }))
    }
  }

  return {
    loading: load.loading || action.loading, error: load.error || action.error,
    query, setQuery, filtered, form, setForm, formError, changePrice, add, remove,
  }
}
