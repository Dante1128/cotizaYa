// Único lugar donde se decide qué implementación usa la app.
// `npm run dev` usa el backend; `npm run demo` usa datos simulados.
import type { Services } from './repositories'
import { httpServices } from './http'
import { mockServices } from './mock'

export const services: Services = import.meta.env.MODE === 'demo' ? mockServices : httpServices
