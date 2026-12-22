import { lineSubtotal, type QuoteLine } from '@/models/types'
import { bs, num } from '@/utils/format'

interface Props {
  lines: QuoteLine[]
  total: number
  materials?: number
  servicesTotal?: number
  unitPriceCol?: boolean
}

export default function QuoteTable({ lines, total, materials, servicesTotal, unitPriceCol }: Props) {
  const span = unitPriceCol ? 2 : 1
  return (
    <div className="scroll-x">
      <table className="t">
        <thead>
          <tr>
            <th scope="col">Detalle</th>
            {unitPriceCol && <th scope="col" className="r">P. unit.</th>}
            <th scope="col" className="r">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id}>
              <td><b>{l.name}</b><div className="small muted">{num(l.qty)} {l.unit}</div></td>
              {unitPriceCol && <td className="r nw">{bs(l.unitPrice)}</td>}
              <td className="r nw"><b>{bs(lineSubtotal(l))}</b></td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {materials !== undefined && <tr><td colSpan={span} className="muted">Materiales</td><td className="r nw">{bs(materials)}</td></tr>}
          {servicesTotal !== undefined && <tr><td colSpan={span} className="muted">Mano de obra y servicios</td><td className="r nw">{bs(servicesTotal)}</td></tr>}
          <tr><th colSpan={span} scope="row">Total</th><td className="r nw"><b>{bs(total)}</b></td></tr>
        </tfoot>
      </table>
    </div>
  )
}
