import { openStore } from './models/store.js'
import { createApp } from './routes/api.js'

const config = {
  identity: process.env.WORKSHOP_IDENTITY ?? 'mario@carpinteria.bo',
  password: process.env.WORKSHOP_PASSWORD,
  workshop: process.env.WORKSHOP_NAME ?? 'Carpintería Don Mario',
  owner: process.env.WORKSHOP_OWNER ?? 'Mario Quispe',
}
if (!config.password) throw new Error('Define WORKSHOP_PASSWORD en backend/.env para iniciar la API.')
const days = Number(process.env.DELIVERY_DAYS ?? 6)
if (!Number.isSafeInteger(days) || days < 1) throw new Error('DELIVERY_DAYS debe ser un entero positivo.')
const store = openStore(process.env.DATABASE_PATH ?? 'data/cotizaya.sqlite')
const port = Number(process.env.PORT ?? 3000)
createApp(store, config).listen(port, () => console.log('API Cotiza Ya en puerto ' + port))

