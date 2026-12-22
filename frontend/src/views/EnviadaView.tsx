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
        <div><h1>Cotización enviada</h1><p className="muted">{q.customer} ya tiene el enlace en su WhatsApp. Te avisamos cuando responda.</p></div>
        <div className="row">
          <Link className="btn ghost sm" to={`/cotizaciones/${number}/pdf`}>Ver PDF</Link>
          <Link className="btn ghost sm" to="/tablero">Ver tablero</Link>
        </div>
      </div>
      <div className="grid-auto">
        <section className="card">
          <div className="row"><StatusPill status={q.status} /><b>{q.number}</b><b>{bs(vm.total)}</b></div>
          <p>Para {q.customer} · {q.furniture}</p>
          <p className="muted">La armaste en {duration(q.buildSeconds)}</p>
          <h2>Qué pasó</h2>
          <ul className="timeline">
            {vm.timeline.map((t) => <li key={t.text}><time>{t.time}</time>{t.text}</li>)}
            <li><time>Ahora</time>Esperando respuesta de {q.customer}</li>
          </ul>
        </section>
        <section className="card">
          <h2>El enlace que recibió</h2>
          <code className="link">{vm.shareUrl}</code>
          <Link className="btn ghost sm" to={`/c/${q.shareToken}`}>Ver cómo lo ve el cliente</Link>
        </section>
      </div>
    </div>
  )
}
