import { Link, useParams } from 'react-router-dom'
import { aiSteps, usePedidoViewModel } from '@/viewmodels/usePedidoViewModel'
import ChatThread from '@/components/ChatThread'

export default function PedidoView() {
  const { id = '' } = useParams()
  const vm = usePedidoViewModel(id)
  const { order } = vm
  return (
    <div className="page">
      {vm.error && <p className="error" role="alert">{vm.error}</p>}
      {!order && vm.loading && <p className="status">Cargando pedido…</p>}
      {order && (
        <>
          <div className="crumbs"><Link to="/pedidos">Pedidos</Link> › {order.customer}</div>
          <div className="head">
            <div>
              <h1>Pedido de {order.customer}</h1>
              <p className="muted">{order.quoteNumber} · {order.phone ? `WhatsApp +${order.phone}` : 'agregado a mano'} · {order.summary}</p>
            </div>
          </div>
          <div className="grid-auto">
            <section className="card">
              <h2>{order.customer} <span className="muted small">{order.receivedLabel}</span></h2>
              <ChatThread messages={order.messages} />
            </section>
            <section className="card">
              <h2>Qué va a hacer la IA</h2>
              <ol className="plain">{aiSteps.map((s) => <li key={s}>{s}</li>)}</ol>
              <p className="muted small">La IA solo elige productos y cantidades. Cada precio sale de tu catálogo, así que no puede inventar uno.</p>
              <button className="btn block" type="button" onClick={vm.startAnalysis}>Proponer partidas con IA</button>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
