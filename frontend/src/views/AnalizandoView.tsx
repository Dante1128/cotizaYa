import { Link, useParams } from 'react-router-dom'
import { aiSteps, useAnalizandoViewModel } from '@/viewmodels/usePedidoViewModel'
import ChatThread from '@/components/ChatThread'

export default function AnalizandoView() {
  const { id = '' } = useParams()
  const vm = useAnalizandoViewModel(id)
  const { order } = vm
  return (
    <div className="page">
      {vm.error && <p className="error" role="alert">{vm.error}</p>}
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
              <ChatThread messages={order.messages} showTranscript />
            </section>
            <section className="card" aria-live="polite">
              <h2>{vm.finished ? 'Listo' : 'Leyendo el pedido…'}</h2>
              {!vm.finished && <p className="muted">Tarda unos segundos.</p>}
              <ul className="steps">
                {aiSteps.map((s, i) => (
                  <li key={s} className={i < vm.doneSteps ? 'done' : i === vm.doneSteps && !vm.finished ? 'active' : ''}>
                    <span className="dot">{i < vm.doneSteps ? '✓' : ''}</span>{s}
                  </li>
                ))}
              </ul>
              <button className="btn block" type="button" disabled={!vm.finished} onClick={vm.viewProposal}>Ver la propuesta</button>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
