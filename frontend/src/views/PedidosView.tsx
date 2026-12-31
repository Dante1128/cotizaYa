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
        <button className="btn ghost" type="button" onClick={() => vm.setForm(vm.form ? null : { customer: '', text: '' })}>Agregar pedido a mano</button>
      </div>
      {vm.error && <p className="error" role="alert">{vm.error}</p>}
      {vm.form && (
        <form className="card" onSubmit={(e) => { e.preventDefault(); vm.create() }}>
          <h2>Pedido a mano</h2>
          <label className="field">Cliente<input className="input" required autoFocus value={vm.form.customer} onChange={(e) => vm.setForm({ ...vm.form!, customer: e.target.value })} /></label>
          <label className="field">Qué pidió<textarea className="input area" rows={4} required placeholder="Escribe el pedido o pega el chat" value={vm.form.text} onChange={(e) => vm.setForm({ ...vm.form!, text: e.target.value })} /></label>
          <button className="btn sm" type="submit" disabled={vm.creating}>Guardar pedido</button>
        </form>
      )}
      {vm.loading && !vm.orders.length && <p className="status">Cargando pedidos…</p>}

      {vm.orders.length > 0 && (
        <section className="card">
          <h2>Pedidos nuevos</h2>
          {vm.orders.map((o) => (
            <article key={o.id} className="order">
              <span className="avatar">{initials(o.customer)}</span>
              <div className="info">
                <div className="row"><b>{o.customer}</b><span className="muted small">{o.receivedLabel}</span><span className="pill nuevo">{o.ready ? 'Listo para cotizar' : 'Nuevo'}</span></div>
                <div>{o.title}</div>
                <div className="muted small">{o.summary}</div>
              </div>
              <Link className="btn sm" to={`/pedidos/${o.id}`}>Cotizar</Link>
            </article>
          ))}
        </section>
      )}

      <section className="stack">
        <div className="row spread"><h2>Últimas cotizaciones</h2><Link to="/tablero">Ver tablero</Link></div>
        <div className="scroll-x">
          <table className="t">
            <thead><tr><th>Número</th><th>Cliente</th><th>Trabajo</th><th className="r">Total</th><th>Estado</th></tr></thead>
            <tbody>
              {vm.recent.map((q) => (
                <tr key={q.number}>
                  <td><Link to={`/cotizaciones/${q.number}/enviada`}><b>{q.number}</b></Link></td><td>{q.customer}</td><td>{q.subject}</td>
                  <td className="r nw"><b>{bs(q.total)}</b></td><td><StatusPill status={q.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
