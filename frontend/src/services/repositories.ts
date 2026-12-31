// Puertos que usan los ViewModels. El front solo conoce estas interfaces.
// Las implementan services/http (backend) y services/mock (demo).
import type {
  Business,
  DashboardStats,
  Order,
  Product,
  Quote,
  QuoteLine,
  QuoteSummary,
} from '@/models/types'

export interface Session {
  workshop: string
  owner: string
  token?: string
}

export interface SetupFile {
  mimeType: string
  /** Base64 sin prefijo. */
  data: string
}

export interface SetupDraft extends Pick<Business, 'name' | 'description' | 'questions' | 'rules'> {
  /** price null = el dueño no lo dijo. */
  products: (Omit<Product, 'id' | 'price'> & { price: number | null })[]
}

export interface BusinessRepository {
  get(): Promise<Business>
  /** La IA lee texto, fotos, PDF o audio y propone la configuración. */
  draft(text: string, files: SetupFile[]): Promise<SetupDraft>
  save(business: Business, products: Omit<Product, 'id'>[]): Promise<Business>
}

export interface AuthRepository {
  login(identity: string, password: string): Promise<Session>
  logout(): Promise<void>
}

export interface OrderRepository {
  list(): Promise<Order[]>
  get(id: string): Promise<Order>
  create(customer: string, text: string): Promise<Order>
  media(messageId: string): Promise<Blob>
}

export interface QuoteRepository {
  /** La IA lee el pedido y propone las partidas (crea un borrador). */
  propose(orderId: string): Promise<Quote>
  get(number: string): Promise<Quote>
  getByToken(token: string): Promise<Quote>
  saveLines(number: string, lines: QuoteLine[]): Promise<Quote>
  /** Envía por WhatsApp: pasa a "esperando". */
  send(number: string): Promise<Quote>
  /** Respuesta del cliente desde el enlace público. */
  respond(token: string, answer: 'aceptada' | 'rechazada'): Promise<Quote>
  recent(limit?: number): Promise<QuoteSummary[]>
  all(): Promise<QuoteSummary[]>
  stats(): Promise<DashboardStats>
}

export interface CatalogRepository {
  list(): Promise<Product[]>
  add(p: Omit<Product, 'id'>): Promise<Product>
  updatePrice(id: string, price: number): Promise<Product>
  remove(id: string): Promise<void>
}

export interface Services {
  auth: AuthRepository
  business: BusinessRepository
  orders: OrderRepository
  quotes: QuoteRepository
  catalog: CatalogRepository
}
