import PDFDocument from 'pdfkit'
import { depositAmount, lineSubtotal, quoteTotal, totalByKind } from '../../../frontend/src/models/types.ts'
import { bs, num } from '../../../frontend/src/utils/format.ts'

// Las fuentes estándar del PDF solo cubren Latin-1.
const clean = value => String(value ?? '').normalize('NFC').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '')

export function quotePdf(quote, business) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: 'Cotización ' + quote.number, Author: clean(business.name) } })
    const chunks = []
    doc.on('data', c => chunks.push(c)).on('end', () => resolve(Buffer.concat(chunks))).on('error', reject)
    const left = 50, right = 545
    const ink = '#13242e', gray = '#53656e'
    const cols = [[left, 235, 'left'], [290, 80, 'right'], [375, 80, 'right'], [460, 85, 'right']]
    const font = (bold, size, color = ink) => doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size).fillColor(color)
    const rule = (color, width) => doc.moveTo(left, doc.y).lineTo(right, doc.y).lineWidth(width).strokeColor(color).stroke()

    font(true, 18).text(clean(business.name), left, 50, { width: 330 })
    const contact = [business.description, business.phone && 'Tel. ' + business.phone].filter(Boolean).join(' · ')
    if (contact) font(false, 9, gray).text(clean(contact), left, doc.y + 3, { width: 330 })
    const headEnd = doc.y
    font(false, 9, gray).text('COTIZACIÓN', 400, 50, { width: 145, align: 'right' })
    font(true, 16).text(quote.number, 400, doc.y + 2, { width: 145, align: 'right' })
    doc.y = Math.max(headEnd, doc.y) + 12
    rule(ink, 1.5)

    doc.y += 14
    font(true, 11).text(clean('Cliente: ' + quote.customer), left)
    font(false, 11).text(clean('Trabajo: ' + quote.subject), left)
      .text(`Fecha: ${quote.issuedLabel} · Válida hasta el ${quote.validUntilLabel}`, left)

    function row(cells, bold, color) {
      font(bold, 10, color)
      const height = Math.max(...cells.map((c, i) => doc.heightOfString(clean(c), { width: cols[i][1] })))
      if (doc.y + height > 770) doc.addPage()
      const y = doc.y
      cells.forEach((c, i) => doc.text(clean(c), cols[i][0], y, { width: cols[i][1], align: cols[i][2] }))
      doc.y = y + height + 6
      rule('#dfe2d6', 0.5)
      doc.y += 6
    }
    doc.y += 18
    row(['Detalle', 'Cantidad', 'P. unit.', 'Subtotal'], true, gray)
    for (const l of quote.lines) row([l.name, `${num(l.qty)} ${l.unit}`, bs(l.unitPrice), bs(lineSubtotal(l))], false)

    if (doc.y > 660) doc.addPage()
    const sum = (name, value, size, bold) => {
      const y = doc.y
      font(bold, size).text(name, 300, y, { width: 110 }).text(value, 400, y, { width: 145, align: 'right' })
      doc.y += 4
    }
    const services = totalByKind(quote.lines, 'servicio')
    if (services) {
      sum('Productos', bs(totalByKind(quote.lines, 'material')), 10, false)
      sum('Servicios', bs(services), 10, false)
    }
    sum('Total', bs(quoteTotal(quote.lines)), 15, true)

    const deposit = quote.depositPercent ? `Anticipo del ${quote.depositPercent}% (${bs(depositAmount(quote))}) para empezar. ` : ''
    font(false, 10, gray).text(`${deposit}Entrega en ${quote.deliveryDays} días hábiles${deposit ? ' desde el anticipo' : ''}.`, left, doc.y + 18, { width: right - left })
    doc.end()
  })
}
