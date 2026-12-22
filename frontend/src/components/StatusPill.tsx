import { statusLabel, type QuoteStatus } from '@/models/types'

export default function StatusPill({ status }: { status: QuoteStatus }) {
  return <span className={`pill ${status}`}>{statusLabel[status]}</span>
}
