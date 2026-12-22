import { Link } from 'react-router-dom'
import { usePedidosViewModel } from '@/viewmodels/usePedidosViewModel'
import { bs, initials } from '@/utils/format'
import StatusPill from '@/components/StatusPill'

export default function PedidosView() {
  const vm = usePedidosViewModel()
  return (
    <div className="page">
      <div className="head">
        <div>
          <h1>Hola, {vm.ownerFirstName}</h1>
          <p className="muted">{vm.greeting}</p>
        </div>
        <button className="btn ghost" type="button">Pegar un chat</button>
      </div>
      {vm.error && <p className="error" role="alert">{vm.error}</p>}
      {vm.loading && !vm.orders.length && <p className="status">Cargando pedidos…</p>}

      {vm.orders.length > 0 && (
        <section className="card">
          <h2>Pedidos nuevos</h2>
          {vm.orders.map((o) => (
            <article key={o.id} className="order">
              <span className="avatar">{initials(o.customer.replace('Doña ', ''))}</span>
              <div className="info">
                <div className="row"><b>{o.customer}</b><span className="muted small">{o.receivedLabel}</span>{o.isNew && <span className="pill nuevo">Nuevo</span>}</div>
                <div>{o.title}</div>
                <div className="muted small">{o.summary}</div>
              </div>
              <Link className="btn sm" to={`/pedidos/${o.id}`}>Cotizar</Link>
            </article>
          ))}
          <p className="muted small">Para traer otro pedido, toca «Cotizar este chat» en WhatsApp o pega aquí el chat exportado.</p>
        </section>
      )}

      <section className="stack">
        <div className="row spread"><h2>Últimas cotizaciones</h2><Link to="/tablero">Ver tablero</Link></div>
        <div className="scroll-x">
          <table className="t">
            <thead><tr><th>Número</th><th>Cliente</th><th>Mueble</th><th className="r">Total</th><th>Estado</th></tr></thead>
            <tbody>
              {vm.recent.map((q) => (
                <tr key={q.number}>
                  <td><b>{q.number}</b></td><td>{q.customer}</td><td>{q.furniture}</td>
                  <td className="r nw"><b>{bs(q.total)}</b></td><td><StatusPill status={q.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Datos de ejemplo.</p>
      </section>
    </div>
  )
}
