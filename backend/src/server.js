import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { openStore } from './models/store.js'
import { createApp } from './routes/api.js'

const env = process.env
const deliveryDays = Number(env.DELIVERY_DAYS || 6)
if (!env.WORKSHOP_PASSWORD) throw new Error('Define WORKSHOP_PASSWORD en backend/.env para iniciar la API.')
if (!Number.isSafeInteger(deliveryDays) || deliveryDays < 1) throw new Error('DELIVERY_DAYS debe ser un entero positivo.')

const dist = fileURLToPath(new URL('../../frontend/dist', import.meta.url))
const config = {
  identity: env.WORKSHOP_IDENTITY || 'admin@cotizaya.bo',
  password: env.WORKSHOP_PASSWORD,
  workshop: env.WORKSHOP_NAME || 'Mi negocio',
  owner: env.WORKSHOP_OWNER || 'Administrador',
  publicUrl: (env.PUBLIC_URL || '').replace(/\/+$/, ''),
  deliveryDays,
  // Si el frontend está compilado, un solo puerto sirve pantallas, API y webhook.
  dist: existsSync(dist) ? dist : undefined,
}
const store = openStore(env.DATABASE_PATH || 'data/cotizaya.sqlite', { demo: env.DEMO_DATA === '1' })
const port = Number(env.PORT || 3000)
const app = createApp(store, config)
app.listen(port, () => {
  console.log('Cotiza Ya en puerto ' + port)
  app.locals.resume()
})
