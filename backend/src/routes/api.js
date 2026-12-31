import express from 'express'
import { randomUUID } from 'node:crypto'
import { authController } from '../controllers/auth.js'
import { quotesController } from '../controllers/quotes.js'
import { businessController, getBusiness } from '../controllers/business.js'
import { webhookController } from '../controllers/webhook.js'
import { amount, find, label, productFields } from '../controllers/validation.js'
import { createOrder, timeLabel } from '../models/orders.js'
import { createAgent } from '../services/agent.js'
import { createAi } from '../services/ai.js'
import { createWhatsApp } from '../services/whatsapp.js'

export function createApp(store, config, { agent = createAgent(createAi()), whatsapp = createWhatsApp(), waitMs } = {}) {
  const app = express()
  const api = express.Router()
  const workshop = () => getBusiness(store, config).name
  const auth = authController(store.db, config, workshop)
  const quotes = quotesController(store, config, agent, whatsapp)
  const business = businessController(store, config, agent)
  const webhook = webhookController(store, config, agent, whatsapp, waitMs)
  const small = express.json({ limit: '256kb' })
  app.locals.resume = webhook.resume
  app.disable('x-powered-by')
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next() },
    // El webhook necesita el cuerpo original para comprobar la firma, y la configuración acepta archivos.
    (req, res, next) => ['/webhook/whatsapp', '/business/draft'].includes(req.path) ? next() : small(req, res, next), api)
  api.get('/webhook/whatsapp', webhook.verify)
  api.post('/webhook/whatsapp', express.raw({ type: '*/*', limit: '3mb' }), webhook.receive)
  api.post('/auth/login', auth.login)
  api.get('/public/quotes/:token', quotes.publicGet)
  api.post('/public/quotes/:token/respond', quotes.respond)
  api.use(auth.authorize)
  api.post('/auth/logout', auth.logout)
  api.get('/business', business.get)
  api.put('/business', business.save)
  api.post('/business/draft', express.json({ limit: '16mb' }), business.draft)
  api.get('/orders', (req, res) => res.json(store.list('order').reverse()))
  api.post('/orders', (req, res) => {
    const customer = label(req.body?.customer, 'cliente')
    const text = label(req.body?.text, 'pedido', 20000)
    const message = { id: randomUUID(), time: timeLabel(), from: 'cliente', kind: 'text', text }
    res.status(201).json(store.transaction(() =>
      createOrder(store, { customer, title: text.split('\n')[0].slice(0, 80), messages: [message] })))
  })
  api.get('/media/:id', (req, res) => {
    const file = find(store, 'media', req.params.id)
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'attachment' })
    res.type(file.mimeType).send(Buffer.from(file.data, 'base64'))
  })
  api.get('/orders/:id', (req, res) => res.json(find(store, 'order', req.params.id)))
  api.post('/orders/:id/propose', quotes.propose)
  api.get('/quotes', quotes.list)
  api.get('/quotes/stats', quotes.stats)
  api.get('/quotes/:number', quotes.get)
  api.get('/quotes/:number/pdf', quotes.pdf)
  api.put('/quotes/:number/lines', quotes.save)
  api.post('/quotes/:number/send', quotes.send)
  api.get('/catalog', (req, res) => res.json(store.list('product')))
  api.post('/catalog', (req, res) => {
    const id = randomUUID()
    res.status(201).json(store.put('product', id, { id, ...productFields(req.body) }))
  })
  api.patch('/catalog/:id', (req, res) => {
    const p = find(store, 'product', req.params.id)
    res.json(store.put('product', p.id, { ...p, price: amount(req.body?.price, 'el precio') }))
  })
  api.delete('/catalog/:id', (req, res) => {
    store.remove('product', find(store, 'product', req.params.id).id)
    res.sendStatus(204)
  })
  if (config.dist) {
    app.use(express.static(config.dist))
    app.get(/^\/(?!api(\/|$))/, (req, res) => res.sendFile('index.html', { root: config.dist }))
  }
  app.use((req, res) => res.status(404).json({ message: 'Ruta desconocida.' }))
  app.use((error, req, res, next) => {
    const status = error.status ?? 500
    if (status >= 500 && !error.status) console.error(error)
    const message = error.type || error instanceof URIError ? 'La solicitud no es válida.' :
      error.status ? error.message : 'No se pudo completar la operación.'
    res.status(status).json({ message })
  })
  return app
}
