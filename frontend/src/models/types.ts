// MODELO (MVVM): tipos de dominio y reglas puras. Sin React, sin red.
// Estos tipos son también el contrato con el backend (ver docs/api-contract.md).

export type ProductKind = 'material' | 'servicio'

export interface Product {
  id: string
  name: string
  kind: ProductKind
  unit: string
  price: number
}

export type MessageKind = 'text' | 'image' | 'audio'

export interface ChatMessage {
  id: string
  time: string
  kind: MessageKind
  /** Sin valor = cliente. */
  from?: 'cliente' | 'negocio'
  /** El archivo está disponible en /api/media/:id. */
  mediaId?: string
  text?: string
  /** Para imágenes: lo que dice el dibujo (texto de ejemplo). */
  imageNotes?: string[]
  audioSeconds?: number
}

export interface Order {
  id: string
  customer: string
  receivedLabel: string
  title: string
  summary: string
  isNew: boolean
  messages: ChatMessage[]
  /** Número de cotización asignado al pedido. */
  quoteNumber: string
  /** Celular de WhatsApp, si el pedido llegó por ahí. */
  phone?: string
  /** El agente ya reunió los datos para cotizar. */
  ready?: boolean
}

export type LineOrigin = 'calculo' | 'foto' | 'audio' | 'supuesto' | 'manual'

export interface QuoteLine {
  id: string
  productId: string | null
  name: string
  note: string
  origin: LineOrigin
  kind: ProductKind
  qty: number
  unit: string
  unitPrice: number
  /** El producto no estaba en el catálogo; el precio lo pone el dueño. */
  manualPrice?: boolean
  saveToCatalog?: boolean
}

export type QuoteStatus = 'borrador' | 'esperando' | 'aceptada' | 'rechazada'

export interface UnderstoodField {
  label: string
  value: string
  source: 'mensaje' | 'foto' | 'audio'
}

export interface Business {
  name: string
  description: string
  phone: string
  /** Datos que el agente pide al cliente. */
  questions: string
  /** Reglas de cálculo y condiciones, en lenguaje natural. */
  rules: string
  depositPercent: number
  deliveryDays: number
  validDays: number
  agentEnabled: boolean
  configured: boolean
}

export interface Quote {
  number: string
  orderId: string
  customer: string
  subject: string
  status: QuoteStatus
  lines: QuoteLine[]
  understood: UnderstoodField[]
  transcript?: string
  issuedLabel: string
  validUntilLabel: string
  depositPercent: number
  deliveryDays: number
  buildSeconds: number
  shareToken: string
  business: Pick<Business, 'name' | 'description' | 'phone'>
  /** Aviso cuando la IA no pudo proponer partidas. */
  message?: string
  delivery?: { state: 'manual' | 'accepted' | 'sent' | 'delivered' | 'read' | 'failed'; error?: string }
}

export interface QuoteSummary {
  number: string
  customer: string
  subject: string
  total: number
  status: QuoteStatus
}

export interface DashboardStats {
  closedMoney: number
  closeRate: number
  sent: number
  avgMinutes: number
  accepted: number
  waiting: number
  rejected: number
}

// ---- Reglas de negocio puras ----

export const lineSubtotal = (l: QuoteLine) => round2(l.qty * l.unitPrice)

export const quoteTotal = (lines: QuoteLine[]) =>
  round2(lines.reduce((s, l) => s + lineSubtotal(l), 0))

export const totalByKind = (lines: QuoteLine[], kind: ProductKind) =>
  round2(lines.filter((l) => l.kind === kind).reduce((s, l) => s + lineSubtotal(l), 0))

export const depositAmount = (q: Pick<Quote, 'lines' | 'depositPercent'>) =>
  round2((quoteTotal(q.lines) * q.depositPercent) / 100)

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export const originLabel: Record<LineOrigin, string> = {
  calculo: 'cálculo',
  foto: 'de la foto',
  audio: 'del audio',
  supuesto: 'supuesto',
  manual: 'puesto a mano',
}

export const statusLabel: Record<QuoteStatus, string> = {
  borrador: 'Borrador',
  esperando: 'Esperando',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
}
