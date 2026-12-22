import { Link, useParams } from 'react-router-dom'
import { useAceptadaViewModel } from '@/viewmodels/useQuoteViewModels'
import StatusPill from '@/components/StatusPill'
import { bs, duration } from '@/utils/format'

export default function AceptadaView() {
  const { number = '' } = useParams()
  const vm = useAceptadaViewModel(number)
  const q = vm.quote
  if (vm.error) return <p className="error" role="alert">{vm.error}</p>
  if (!q) return <p className="status">Cargando…</p>
  return (
    <div className="page">
      <div className="banner" role="status">{q.customer} aceptó la cotización {q.number} por {bs(vm.total)}</div>
      <div className="head">
        <div><h1>¡Cotización aceptada!</h1><p className="muted">Ahora pide el anticipo para empezar el trabajo.</p></div>
        <div className="row">
          <Link className="btn ghost sm" to="/pedidos">Volver a pedidos</Link>
          <Link className="btn ghost sm" to="/tablero">Ver tablero</Link>
        </div>
      </div>
      <div className="grid-auto">
        <section className="card">
          <div className="row"><StatusPill status={q.status} /><b>{q.number}</b><b>{bs(vm.total)}</b></div>
          <p>Para {q.customer} · {q.furniture}</p>
          <p className="muted">La armaste en {duration(q.buildSeconds)}</p>
        </section>
        <section className="card">
          <h2>Siguiente paso</h2>
          <p>Anticipo del {q.depositPercent}%: <b>{bs(vm.deposit)}</b></p>
          <a className="btn" href={vm.whatsappUrl} target="_blank" rel="noopener noreferrer">Pedir anticipo por WhatsApp</a>
          <p className="muted small">La entrega se cuenta desde el anticipo: {q.deliveryDays} días hábiles.</p>
        </section>
      </div>
    </div>
  )
}
