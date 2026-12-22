// Único lugar donde se decide qué implementación usa la app.
// Para conectar el backend: crear services/http/index.ts (fetch a /api/...)
// que cumpla `Services` y activarlo con VITE_API=http.
import type { Services } from './repositories'
import { mockServices } from './mock'

export const services: Services = mockServices
