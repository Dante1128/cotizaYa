import { Link, useParams } from 'react-router-dom'
import { usePropuestaViewModel } from '@/viewmodels/usePropuestaViewModel'
import { originLabel } from '@/models/types'
import { bs, num } from '@/utils/format'

export default function PropuestaView() {
  const { number = '' } = useParams()
  const vm = usePropuestaViewModel(number)
  const { quote } = vm
  return (
    <div className="page">
      {vm.error && <p className="error" role="alert">{vm.error}</p>}
      {!quote && vm.loading && <p className="status">Cargando…</p>}
      {quote && (
        <>
          <div className="crumbs"><Link to="/pedidos">Pedidos</Link> › <Link to={`/pedidos/${quote.orderId}`}>{quote.customer}</Link> › Partidas</div>
          <div className="head">
            <div>
              <h1>{quote.number} · {quote.subject} para {quote.customer}</h1>
              <p className="muted">{vm.lines.length} partidas. Revisa y cambia lo que quieras.</p>
            </div>
            <div className="row">
              <Link className="btn ghost sm" to={`/pedidos/${quote.orderId}`}>Ver pedido</Link>
              <button className="btn sm" type="button" onClick={vm.goPdf}>Ver PDF y enviar</button>
            </div>
          </div>

          {quote.message && <p className="notice">{quote.message}</p>}
          {vm.unpriced > 0 && <p className="notice">Falta poner precio a {vm.unpriced}. No estaba en tu catálogo.</p>}

          <div className="grid-wide">
            <section className="card">
              <h2>Partidas</h2>
              <div className="scroll-x">
                <table className="t">
                  <thead>
                    <tr><th>Partida</th><th className="r">Cantidad</th><th>Unidad</th><th className="r">P. unit. (Bs)</th><th className="r">Subtotal</th><th><span className="sr">Quitar</span></th></tr>
                  </thead>
                  <tbody>
                    {vm.lines.map((l) => (
                      <tr key={l.id} className={l.unitPrice > 0 ? '' : 'hl'}>
                        <td>
                          <b>{l.name}</b>
                          <div className="small muted">{l.note} · {originLabel[l.origin]}</div>
                          {l.manualPrice && (
                            <label className="small save">
                              <input type="checkbox" checked={!!l.saveToCatalog} onChange={(e) => vm.setSaveToCatalog(l.id, e.target.checked)} /> Guardar en mi catálogo
                            </label>
                          )}
                        </td>
                        <td className="r"><input className="input num" aria-label={`Cantidad de ${l.name}`} inputMode="decimal" key={`q${l.qty}`} defaultValue={num(l.qty)} onBlur={(e) => vm.setQty(l.id, e.target.value)} /></td>
                        <td>{l.unit}</td>
                        <td className="r"><input className="input num" aria-label={`Precio de ${l.name}`} inputMode="decimal" key={`p${l.unitPrice}`} defaultValue={num(l.unitPrice)} onBlur={(e) => vm.setPrice(l.id, e.target.value)} /></td>
                        <td className="r nw"><b>{bs(vm.subtotal(l))}</b></td>
                        <td><button className="x" type="button" aria-label={`Quitar ${l.name}`} onClick={() => vm.removeLine(l.id)}>×</button></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr><th colSpan={4} scope="row">Total</th><td className="r nw"><b>{bs(vm.total)}</b></td><td /></tr></tfoot>
                </table>
              </div>
              {vm.addable.length > 0 && (
                <div className="row">
                  <label className="field grow">Agregar del catálogo
                    <select className="input" value={vm.pickId} onChange={(e) => vm.setPickId(e.target.value)}>
                      <option value="">Elegir producto…</option>
                      {vm.addable.map((p) => <option key={p.id} value={p.id}>{p.name} · {bs(p.price)}/{p.unit}</option>)}
                    </select>
                  </label>
                  <button className="btn ghost sm" type="button" disabled={!vm.pickId} onClick={vm.addFromCatalog}>Agregar</button>
                </div>
              )}
            </section>

            <aside className="card">
              <h2>Lo que entendió la IA</h2>
              <dl className="dl">
                {quote.understood.map((u) => (
                  <div key={u.label} style={{ display: 'contents' }}>
                    <dt>{u.label}</dt><dd>{u.value} <span className="muted small">del {u.source}</span></dd>
                  </div>
                ))}
              </dl>
              {quote.transcript && (
                <>
                  <h3 className="small">Transcripción del audio</h3>
                  <blockquote>«{quote.transcript}»</blockquote>
                </>
              )}
              <div className="sum">
                <div><span>Productos</span><b>{bs(vm.materials)}</b></div>
                <div><span>Servicios</span><b>{bs(vm.servicesTotal)}</b></div>
                <div className="tot"><span>Total</span><b>{bs(vm.total)}</b></div>
              </div>
              <button className="btn block" type="button" onClick={vm.goPdf}>Ver PDF y enviar</button>
              <p className="muted small">Cada precio sale de tu catálogo. Si pones uno a mano, puedes guardarlo en el catálogo.</p>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
