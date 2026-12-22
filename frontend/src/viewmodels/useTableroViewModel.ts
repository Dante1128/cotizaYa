import { useState } from 'react'
import { services } from '@/services'
import { useLoad } from './useAsync'
import type { DashboardStats, QuoteSummary } from '@/models/types'

export function useTableroViewModel() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [quotes, setQuotes] = useState<QuoteSummary[]>([])
  const { loading, error } = useLoad(async () => {
    const [s, q] = await Promise.all([services.quotes.stats(), services.quotes.all()])
    setStats(s)
    setQuotes(q)
  }, [])

  const pct = (n: number) => (stats?.sent ? Math.round((n / stats.sent) * 100) : 0)
  const bars = stats
    ? [
        { label: 'Aceptadas', value: stats.accepted, width: pct(stats.accepted), accent: true },
        { label: 'Esperando respuesta', value: stats.waiting, width: pct(stats.waiting), accent: false },
        { label: 'Rechazadas', value: stats.rejected, width: pct(stats.rejected), accent: false },
      ]
    : []
  return { loading, error, stats, quotes, bars, month: 'Diciembre de 2026' }
}
