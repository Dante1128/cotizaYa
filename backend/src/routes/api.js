import express from 'express'
import { randomUUID } from 'node:crypto'
import { authController } from '../controllers/auth.js'
import { quotesController } from '../controllers/quotes.js'
import { amount, find, productFields } from '../controllers/validation.js'
import { analyze } from '../services/proposal.js'

export function createApp(store, config, analyzer = analyze) {
  const app = express()
  const api = express.Router()
  const auth = authController(store.db, config)
  const quotes = quotesController(store, analyzer)
  app.disable('x-powered-by')
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next() }, express.json({ limit: '256kb' }), api)
  api.post('/auth/login', auth.login)
  api.get('/public/quotes/:token', quotes.publicGet)
  api.post('/public/quotes/:token/respond', quotes.respond)
  api.use(auth.authorize)
  api.post('/auth/logout', auth.logout)
  api.get('/orders', (req, res) => res.json(store.list('order')))
  api.get('/orders/:id', (req, res) => res.json(find(store, 'order', req.params.id)))
  api.post('/orders/:id/propose', quotes.propose)
  api.get('/quotes', quotes.list)
  api.get('/quotes/stats', quotes.stats)
  api.get('/quotes/:number', quotes.get)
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
  app.use((req, res) => res.status(404).json({ message: 'Ruta desconocida.' }))
  app.use((error, req, res, next) => {
    const status = error.status ?? 500
    const message = error.type || error instanceof URIError ? 'La solicitud no es válida.' :
      status < 500 ? error.message : 'No se pudo completar la operación.'
    res.status(status).json({ message })
  })
  return app
}
