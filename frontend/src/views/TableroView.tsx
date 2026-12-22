import { useTableroViewModel } from '@/viewmodels/useTableroViewModel'
import StatusPill from '@/components/StatusPill'
import { bs, num } from '@/utils/format'

export default function TableroView() {
  const vm = useTableroViewModel()
  const s = vm.stats
  return (
    <div className="page">
      <div className="head"><div><h1>Tablero del mes</h1><p className="muted">{vm.month} · datos de ejemplo, salvo lo que cotices ahora.</p></div></div>
      {vm.error && <p className="error" role="alert">{vm.error}</p>}
      {!s && vm.loading && <p className="status">Cargando…</p>}
      {s && (
        <>
          <div className="kpis">
            <div className="kpi"><small>Dinero cerrado</small><b style={{ color: 'var(--pink)' }}>{bs(s.closedMoney)}</b></div>
            <div className="kpi"><small>Tasa de cierre</small><b>{s.closeRate}%</b></div>
            <div className="kpi"><small>Cotizaciones enviadas</small><b>{s.sent}</b></div>
            <div className="kpi"><small>Tiempo promedio</small><b>{num(s.avgMinutes)} min</b></div>
          </div>
          <div className="grid-auto">
            <section className="card">
              <h2>Estado de tus cotizaciones</h2>
              {vm.bars.map((b) => (
                <div key={b.label} className="bar">
                  <div><span>{b.label}</span><b>{b.value}</b></div>
                  <span><i className={b.accent ? 'accent' : ''} style={{ width: `${b.width}%` }} /></span>
                </div>
              ))}
            </section>
            <section className="card">
              <h2>Cotización de Doña Rosa</h2>
              <div className="bar"><div><span>A mano (supuesto)</span><b>45 min</b></div><span><i style={{ width: '100%' }} /></span></div>
              <div className="bar"><div><span>Con Cotiza Ya</span><b>2 min 10 s</b></div><span><i className="accent" style={{ width: '5%' }} /></span></div>
              <p className="muted small">Los 45 minutos a mano son un supuesto para comparar.</p>
            </section>
          </div>
          <section className="stack">
            <h2>Cotizaciones</h2>
            <div className="scroll-x">
              <table className="t">
                <thead><tr><th>Número</th><th>Cliente</th><th>Mueble</th><th className="r">Total</th><th>Estado</th></tr></thead>
                <tbody>
                  {vm.quotes.map((q) => (
                    <tr key={q.number}>
                      <td><b>{q.number}</b></td><td>{q.customer}</td><td>{q.furniture}</td>
                      <td className="r nw"><b>{bs(q.total)}</b></td><td><StatusPill status={q.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
