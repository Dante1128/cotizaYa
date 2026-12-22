import { Link, useParams } from 'react-router-dom'
import { usePdfViewModel } from '@/viewmodels/useQuoteViewModels'
import QuoteSheet from '@/components/QuoteSheet'

export default function PdfView() {
  const { number = '' } = useParams()
  const vm = usePdfViewModel(number)
  return (
    <div className="page">
      <div className="noprint">
        {vm.error && <p className="error" role="alert">{vm.error}</p>}
        <div className="crumbs"><Link to="/pedidos">Pedidos</Link> › PDF</div>
        <div className="head" style={{ marginTop: 10 }}>
          <div><h1>Vista previa del PDF</h1><p className="muted">Así lo va a recibir {vm.quote?.customer} por WhatsApp.</p></div>
          <div className="row">
            <Link className="btn ghost sm" to={`/cotizaciones/${number}`}>Volver a editar</Link>
            <button className="btn ghost sm" type="button" onClick={vm.download}>Descargar PDF</button>
            <button className="btn sm" type="button" disabled={vm.sending} onClick={vm.send}>{vm.sending ? 'Enviando…' : 'Enviar por WhatsApp'}</button>
          </div>
        </div>
      </div>
      {!vm.quote && vm.loading && <p className="status">Preparando el PDF…</p>}
      {vm.quote && <QuoteSheet detailed quote={vm.quote} total={vm.total} materials={vm.materials} servicesTotal={vm.servicesTotal} deposit={vm.deposit} />}
    </div>
  )
}
