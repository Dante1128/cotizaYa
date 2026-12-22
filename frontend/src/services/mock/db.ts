// Datos de ejemplo (los mismos del diseño). Precios NO reales de mercado.
import type { Order, Product, Quote, QuoteLine } from '@/models/types'

export const wait = (ms = 250) => new Promise<void>((r) => setTimeout(r, ms))

export const products: Product[] = [
  { id: 'p-mel-b', name: 'Plancha melamina blanca 18 mm', kind: 'material', unit: 'plancha', price: 390 },
  { id: 'p-mel-m', name: 'Plancha melamina color madera 18 mm', kind: 'material', unit: 'plancha', price: 420 },
  { id: 'p-mdf', name: 'Fondo MDF 3 mm', kind: 'material', unit: 'plancha', price: 95 },
  { id: 'p-canto', name: 'Canto PVC 22 mm', kind: 'material', unit: 'metro', price: 3.5 },
  { id: 'p-bisagra', name: 'Bisagra cierre lento', kind: 'material', unit: 'unidad', price: 18 },
  { id: 'p-corredera', name: 'Corredera telescópica 45 cm', kind: 'material', unit: 'par', price: 48 },
  { id: 'p-jalador', name: 'Jalador de aluminio', kind: 'material', unit: 'unidad', price: 12 },
  { id: 'p-barra', name: 'Barra de colgar cromada', kind: 'material', unit: 'unidad', price: 40 },
  { id: 'p-soporte', name: 'Soporte oculto para repisa', kind: 'material', unit: 'juego', price: 35 },
  { id: 'p-vidrio', name: 'Vidrio 4 mm', kind: 'material', unit: 'm²', price: 130 },
  { id: 'p-tornillos', name: 'Tornillería y tarugos', kind: 'material', unit: 'kit', price: 25 },
  { id: 'p-mano', name: 'Mano de obra', kind: 'servicio', unit: 'día', price: 250 },
  { id: 'p-instal', name: 'Instalación a domicilio', kind: 'servicio', unit: 'servicio', price: 150 },
  { id: 'p-transp', name: 'Transporte', kind: 'servicio', unit: 'viaje', price: 80 },
]

export const orders: Order[] = [
  {
    id: 'rosa',
    customer: 'Doña Rosa',
    receivedLabel: 'Hoy, 17:45',
    title: 'Ropero para el cuarto de su hija',
    summary: '4 mensajes · un dibujo · un audio de 0:17',
    isNew: true,
    quoteNumber: 'COT-0013',
    messages: [
      { id: 'm1', time: '17:42', kind: 'text', text: 'Buenas tardes maestro' },
      { id: 'm2', time: '17:42', kind: 'text', text: 'Quiero un ropero para el cuarto de mi hija. Le mando el dibujito' },
      { id: 'm3', time: '17:43', kind: 'image', imageNotes: ['2,00 m', '1,20 m', 'espejo', '3 cajones'], text: 'Así más o menos' },
      {
        id: 'm4',
        time: '17:45',
        kind: 'audio',
        audioSeconds: 17,
        text: 'Maestro, que sea de melamina blanca, con tres cajones abajo y una barra para colgar. En una puerta quiero un espejo. ¿Cuánto me saldría con instalación?',
      },
    ],
  },
  {
    id: 'valeria',
    customer: 'Valeria',
    receivedLabel: 'Hoy, 10:16',
    title: 'Escritorio de 1,40 m color roble',
    summary: '2 mensajes · un audio de 0:12',
    isNew: true,
    quoteNumber: 'COT-0014',
    messages: [
      { id: 'v1', time: '10:14', kind: 'text', text: 'Hola, necesito un escritorio de 1,40 m' },
      {
        id: 'v2',
        time: '10:16',
        kind: 'audio',
        audioSeconds: 12,
        text: 'Lo quiero color roble, con un cajón. Sin instalación, yo lo recojo.',
      },
    ],
  },
]

const L = (
  id: string,
  productId: string | null,
  note: string,
  origin: QuoteLine['origin'],
  qty: number,
  extra: Partial<QuoteLine> = {},
): QuoteLine => {
  const p = products.find((x) => x.id === productId)
  return {
    id,
    productId,
    name: p?.name ?? '',
    note,
    origin,
    kind: p?.kind ?? 'material',
    qty,
    unit: p?.unit ?? 'unidad',
    unitPrice: p?.price ?? 0,
    ...extra,
  }
}

/** Lo que "propone la IA" para cada pedido (simulado). */
export function proposalFor(orderId: string): Pick<Quote, 'furniture' | 'lines' | 'understood' | 'transcript' | 'depositPercent' | 'deliveryDays' | 'buildSeconds'> {
  const order = orders.find((o) => o.id === orderId)!
  if (orderId === 'rosa') {
    return {
      furniture: 'Ropero',
      transcript: order.messages[3].text,
      depositPercent: 50,
      deliveryDays: 6,
      buildSeconds: 130,
      understood: [
        { label: 'Mueble', value: 'Ropero', source: 'mensaje' },
        { label: 'Medidas', value: '2,00 m alto × 1,20 m ancho', source: 'foto' },
        { label: 'Puertas', value: '2', source: 'foto' },
        { label: 'Cajones', value: '3', source: 'foto' },
        { label: 'Color', value: 'blanca', source: 'audio' },
        { label: 'Extra', value: 'espejo para puerta', source: 'foto' },
        { label: 'Entrega', value: 'con instalación', source: 'audio' },
      ],
      lines: [
        L('l1', 'p-mel-b', 'Calculado con 2,00 × 1,20 × 0,55 m + 15% de desperdicio', 'calculo', 3),
        L('l2', 'p-mdf', 'Fondo del mueble', 'calculo', 1),
        L('l3', 'p-canto', 'Bordes de todas las piezas', 'calculo', 26),
        L('l4', 'p-bisagra', '2 puertas × 3 bisagras', 'foto', 6),
        L('l5', 'p-corredera', '3 cajones → 3 pares', 'foto', 3),
        L('l6', 'p-jalador', '2 puertas + 3 cajones', 'calculo', 5),
        L('l7', 'p-barra', 'Pidió barra para colgar', 'audio', 1),
        L('l8', 'p-tornillos', 'Armado del mueble', 'supuesto', 1),
        L('l9', null, 'No estaba en tu catálogo', 'manual', 1, { name: 'Espejo para puerta', unit: 'unidad', unitPrice: 220, manualPrice: true, saveToCatalog: true }),
        L('l10', 'p-mano', '4 días estimados para ropero', 'calculo', 4),
        L('l11', 'p-instal', 'Pidió instalación', 'audio', 1),
        L('l12', 'p-transp', 'Hay que llevarlo a su casa', 'audio', 1),
      ],
    }
  }
  return {
    furniture: 'Escritorio',
    transcript: order.messages[1].text,
    depositPercent: 50,
    deliveryDays: 5,
    buildSeconds: 95,
    understood: [
      { label: 'Mueble', value: 'Escritorio', source: 'mensaje' },
      { label: 'Medidas', value: '1,40 m de largo', source: 'mensaje' },
      { label: 'Cajones', value: '1', source: 'audio' },
      { label: 'Color', value: 'roble', source: 'audio' },
      { label: 'Entrega', value: 'la recoge el cliente', source: 'audio' },
    ],
    lines: [
      L('l1', 'p-mel-m', 'Calculado con 1,40 × 0,60 m + 15% de desperdicio', 'calculo', 2),
      L('l2', 'p-canto', 'Bordes de todas las piezas', 'calculo', 12),
      L('l3', 'p-corredera', '1 cajón → 1 par', 'audio', 1),
      L('l4', 'p-jalador', '1 cajón', 'calculo', 1),
      L('l5', 'p-tornillos', 'Armado del mueble', 'supuesto', 1),
      L('l6', 'p-mano', '2 días estimados para escritorio', 'calculo', 2),
    ],
  }
}

/** Cotizaciones anteriores (datos de ejemplo). */
export const pastQuotes = [
  { number: 'COT-0012', customer: 'Marta S.', furniture: 'Cómoda', total: 2150, status: 'rechazada' },
  { number: 'COT-0011', customer: 'Andrés V.', furniture: 'Ropero', total: 3900, status: 'esperando' },
  { number: 'COT-0010', customer: 'Carla R.', furniture: 'Repisas flotantes', total: 610, status: 'aceptada' },
  { number: 'COT-0009', customer: 'Hostal Las Lomas', furniture: '8 veladores', total: 5280, status: 'aceptada' },
  { number: 'COT-0008', customer: 'Lucía P.', furniture: 'Escritorio', total: 1420, status: 'rechazada' },
  { number: 'COT-0007', customer: 'Jorge M.', furniture: 'Alacena de cocina', total: 6850, status: 'aceptada' },
] as const
