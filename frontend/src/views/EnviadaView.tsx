import { Link, useParams } from 'react-router-dom'
import { useEnviadaViewModel } from '@/viewmodels/useQuoteViewModels'
import StatusPill from '@/components/StatusPill'
import { bs, duration } from '@/utils/format'

export default function EnviadaView() {
  const { number = '' } = useParams()
  const vm = useEnviadaViewModel(number)
  const q = vm.quote
  if (vm.error) return <p className="error" role="alert">{vm.error}</p>
  if (!q) return <p className="status">Cargando…</p>
  return (
    <div className="page">
      <div className="crumbs"><Link to="/pedidos">Pedidos</Link> › {q.customer}</div>
      <div className="head">
        <div><h1>{vm.byWhatsapp ? 'Cotización enviada' : 'Cotización lista para compartir'}</h1><p className="muted">Aquí verás la respuesta de {q.customer}.</p></div>
        <div className="row">
          <Link className="btn ghost sm" to={`/cotizaciones/${number}/pdf`}>Ver PDF</Link>
          <Link className="btn ghost sm" to="/tablero">Ver tablero</Link>
        </div>
      </div>
      <div className="grid-auto">
        <section className="card">
          <div className="row"><StatusPill status={q.status} /><b>{q.number}</b><b>{bs(vm.total)}</b></div>
          <p>Para {q.customer} · {q.subject}</p>
          <p className="muted">La armaste en {duration(q.buildSeconds)}</p>
          {vm.failed ? <p className="error" role="alert">{vm.deliveryText}</p> : <p role="status">{vm.deliveryText}</p>}
          {q.status === 'aceptada' && <Link className="btn sm" to={`/cotizaciones/${number}/aceptada`}>Pedir anticipo</Link>}
        </section>
        <section className="card">
          <h2>Enlace para el cliente</h2>
          <code className="link">{vm.shareUrl}</code>
          <Link className="btn ghost sm" to={`/c/${q.shareToken}`}>Ver cómo lo ve el cliente</Link>
        </section>
      </div>
    </div>
  )
}
