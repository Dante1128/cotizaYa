import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { openStore } from '../src/models/store.js'
import { createApp } from '../src/routes/api.js'
import { createWhatsApp } from '../src/services/whatsapp.js'

async function fixture(t, propose, filename = ':memory:') {
  const store = openStore(filename, { demo: true })
  const account = { identity: 'demo', password: 'test-password', workshop: 'Taller', owner: 'Mario' }
  const server = createApp(store, account, { agent: { propose }, whatsapp: createWhatsApp({}) }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    store.db.close()
  })
  let token
  async function call(path, method = 'GET', body, authorized = true) {
    const headers = { 'Content-Type': 'application/json' }
    if (authorized && token) headers.Authorization = 'Bearer ' + token
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path,
      { method, headers, body: JSON.stringify(body) })
    return { status: res.status, data: res.status === 204 ? null : await res.json() }
  }
  assert.equal((await call('/orders')).status, 401)
  assert.equal((await call('/auth/login', 'POST', { identity: 'demo', password: 'incorrecta' })).status, 401)
  const login = await call('/auth/login', 'POST', account)
  assert.equal(login.data.owner, 'Mario')
  token = login.data.token
  return call
}

test('flujo del taller y del cliente con precios de catálogo y persistencia', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'cotizaya-'))
  const file = join(dir, 'test.sqlite')
  let analyses = 0
  const call = await fixture(t, async () => {
    analyses++
    return { lines: [{ productId: 'p-mdf', qty: 2, unitPrice: 999 }] }
  }, file)
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const order = (await call('/orders')).data.find(o => o.id === 'rosa')
  assert.deepEqual((await call('/orders/' + order.id)).data, order)
  const product = (await call('/catalog', 'POST', { name: 'Tirador', kind: 'material', unit: 'u', price: 5 })).data
  assert.ok((await call('/catalog')).data.some(p => p.id === product.id))
  assert.equal((await call('/catalog/p-mdf', 'PATCH', { price: 12.34 })).data.price, 12.34)
  const propose = () => call('/orders/' + order.id + '/propose', 'POST')
  const [first, second] = await Promise.all([propose(), propose()])
  const q = first.data
  assert.deepEqual(q, second.data)
  assert.equal(analyses, 1)
  assert.equal(q.lines[0].unitPrice, 12.34)
  const path = '/quotes/' + q.number
  const pub = '/public/quotes/' + q.shareToken
  assert.equal((await call(pub, 'GET', undefined, false)).status, 404)
  const manual = { ...q.lines[0], id: 'custom', productId: null, name: 'Espejo', manualPrice: true, saveToCatalog: true, unitPrice: 10 }
  const saved = await call(path + '/lines', 'PUT', [{ ...q.lines[0], unitPrice: 500 }, manual])
  assert.equal(saved.data.lines[0].unitPrice, 12.34)
  assert.equal((await call(path)).data.lines.length, 2)
  assert.equal((await call(path + '/send', 'POST')).data.status, 'esperando')
  assert.equal((await call(path + '/send', 'POST')).status, 200)
  assert.equal((await call('/catalog')).data.filter(p => p.name === 'Espejo').length, 1)
  assert.equal((await call(path + '/lines', 'PUT', [])).status, 409)
  assert.equal((await call(pub, 'GET', undefined, false)).data.number, q.number)
  assert.equal((await call(pub + '/respond', 'POST', { answer: 'aceptada' }, false)).data.status, 'aceptada')
  assert.equal((await call(pub + '/respond', 'POST', { answer: 'rechazada' }, false)).status, 409)
  assert.equal((await call('/quotes?limit=1')).data[0].total, 44.68)
  assert.equal((await call('/quotes/stats')).data.closedMoney, 44.68)
  assert.equal((await call('/auth/logout', 'POST')).status, 204)
  assert.equal((await call('/catalog')).status, 401)
  const reopened = openStore(file)
  try {
    assert.equal(reopened.publicQuote(q.shareToken).status, 'aceptada')
  } finally {
    reopened.db.close()
  }
})

test('si la IA falla se conserva un borrador editable con explicación', async t => {
  const call = await fixture(t, async () => { throw new Error('Sin proveedor') })
  const { data } = await call('/orders/rosa/propose', 'POST')
  assert.deepEqual(data.lines, [])
  assert.match(data.message, /catálogo/)
  assert.equal((await call('/quotes/' + data.number + '/send', 'POST')).status, 409)
  assert.equal((await call('/quotes/stats')).data.avgMinutes, 0)
})

