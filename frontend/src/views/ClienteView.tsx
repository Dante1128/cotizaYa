import { useParams } from 'react-router-dom'
import { useClienteViewModel } from '@/viewmodels/useQuoteViewModels'
import QuoteSheet from '@/components/QuoteSheet'
import { bs } from '@/utils/format'

export default function ClienteView() {
  const { token = '' } = useParams()
  const vm = useClienteViewModel(token)
  const q = vm.quote
  return (
    <div className="client">
      {vm.error && <p className="error" role="alert">{vm.error}</p>}
      {!q && !vm.error && <p className="status">Cargando cotización…</p>}
      {q && (
        <>
          <QuoteSheet
            quote={q} total={vm.total} materials={vm.materials} servicesTotal={vm.servicesTotal} deposit={vm.deposit}
            intro={
              <div>
                <h1 className="hello">Hola, {q.customer}. Este es el precio de su {q.furniture.toLowerCase()}.</h1>
                <p className="muted small">Cotización {q.number} · válida hasta el {q.validUntilLabel}</p>
                <div className="total-big">{bs(vm.total)}</div>
                <p className="muted">Total · anticipo del {q.depositPercent}% para empezar: {bs(vm.deposit)} · entrega en {q.deliveryDays} días hábiles</p>
              </div>
            }
          />
          {q.status === 'esperando' && (
            <div className="actions">
              <button className="btn" type="button" disabled={vm.busy} onClick={() => vm.respond('aceptada')}>Aceptar cotización</button>
              <button className="btn ghost" type="button" onClick={vm.askChange}>Pedir un cambio</button>
              <button className="btn ghost" type="button" disabled={vm.busy} onClick={() => vm.respond('rechazada')}>Rechazar</button>
            </div>
          )}
          {q.status === 'rechazada' && <p className="status">Respondiste que no. Gracias por avisar.</p>}
          {q.status === 'aceptada' && <p className="status">Ya aceptaste esta cotización. ¡Gracias!</p>}
          {q.status === 'borrador' && <p className="status">El maestro todavía no envió esta cotización.</p>}
          <p className="muted small" style={{ textAlign: 'center' }}>Si tiene dudas, escríbale al maestro por WhatsApp.</p>
        </>
      )}
    </div>
  )
}
