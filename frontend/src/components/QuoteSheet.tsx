import type { ReactNode } from 'react'
import type { Quote } from '@/models/types'
import { bs } from '@/utils/format'
import QuoteTable from './QuoteTable'

interface Props {
  quote: Quote
  total: number
  materials: number
  servicesTotal: number
  deposit: number
  /** PDF = con precio unitario y subtotales; cliente = más simple. */
  detailed?: boolean
  intro?: ReactNode
}

export default function QuoteSheet({ quote, total, materials, servicesTotal, deposit, detailed, intro }: Props) {
  return (
    <article className="sheet">
      <header className="sheet-head">
        <div>
          <b style={{ fontSize: 22 }}>{quote.business.name}</b>
          <div className="muted small">{[quote.business.description, quote.business.phone && `Tel. ${quote.business.phone}`].filter(Boolean).join(' · ')}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="muted small">COTIZACIÓN</div>
          <b style={{ fontSize: 22 }}>{quote.number}</b>
        </div>
      </header>
      {intro ?? (
        <div className="row" style={{ gap: 28 }}>
          <div><div className="muted small">Cliente</div><b>{quote.customer}</b></div>
          <div><div className="muted small">Fecha</div><b>{quote.issuedLabel}</b></div>
          <div><div className="muted small">Válida hasta</div><b>{quote.validUntilLabel}</b></div>
        </div>
      )}
      <QuoteTable
        lines={quote.lines}
        total={total}
        materials={detailed ? materials : undefined}
        servicesTotal={detailed ? servicesTotal : undefined}
        unitPriceCol={detailed}
      />
      <p className="small">
        <b>Condiciones:</b> {quote.depositPercent > 0 && <>anticipo del {quote.depositPercent}% ({bs(deposit)}) para empezar. </>}
        Entrega en {quote.deliveryDays} días hábiles{quote.depositPercent > 0 && ' desde el anticipo'}. Precios válidos hasta el {quote.validUntilLabel}.
      </p>
      <footer className="muted small">Generado con Cotiza Ya</footer>
    </article>
  )
}
