// Puertos que usan los ViewModels. El front solo conoce estas interfaces.
// Hoy las implementa services/mock; cuando el backend esté listo se
// implementan con fetch en services/http y se cambia en services/index.ts.
import type {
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
}

export interface AuthRepository {
  login(identity: string, password: string): Promise<Session>
  logout(): Promise<void>
}

export interface OrderRepository {
  list(): Promise<Order[]>
  get(id: string): Promise<Order>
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
}

export interface Services {
  auth: AuthRepository
  orders: OrderRepository
  quotes: QuoteRepository
  catalog: CatalogRepository
}
