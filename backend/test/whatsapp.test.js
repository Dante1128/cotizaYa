import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { openStore } from '../src/models/store.js'
import { createApp } from '../src/routes/api.js'
import { createAgent } from '../src/services/agent.js'
import { createWhatsApp } from '../src/services/whatsapp.js'

const PHONE = '59170000000'
const env = { WHATSAPP_PHONE_NUMBER_ID: '111', WHATSAPP_TOKEN: 't', WHATSAPP_VERIFY_TOKEN: 'frase', WHATSAPP_APP_SECRET: 'secreto' }

async function fixture(t, answers) {
  const sent = [], requests = []
  const whatsapp = { ...createWhatsApp(env),
    sendText: async (to, text) => { sent.push({ to, text }); return 'out-' + sent.length },
    sendPdf: async (to, pdf, filename, caption) => {
      if (whatsapp.fail) throw whatsapp.fail
      sent.push({ to, pdf, filename, caption })
      return 'pdf-1'
    },
    download: async () => ({ mimeType: 'audio/ogg', data: Buffer.from('audio').toString('base64') }),
  }
  const agent = createAgent(async request => {
    requests.push(request)
    const answer = answers.shift()
    if (answer instanceof Error) throw answer
    return typeof answer === 'function' ? answer(request) : answer
  })
  const store = openStore(':memory:')
  const config = { identity: 'demo', password: 'clave', workshop: 'Mi negocio', owner: 'Ana', publicUrl: 'https://ejemplo.test' }
  const server = createApp(store, config, { agent, whatsapp, waitMs: 40 }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => { await new Promise(r => server.close(r)); store.db.close() })
  const url = 'http://127.0.0.1:' + server.address().port + '/api'
  let token
  async function call(path, method = 'GET', body) {
    const res = await fetch(url + path, { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token } })
    const type = res.headers.get('content-type') ?? ''
    return { status: res.status, data: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) }
  }
  token = (await call('/auth/login', 'POST', config)).data.token
  async function hook(value, secret = 'secreto') {
    const body = JSON.stringify({ entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '111' }, ...value } }] }] })
    const signature = 'sha256=' + createHmac('sha256', secret).update(body).digest('hex')
    return (await fetch(url + '/webhook/whatsapp', { method: 'POST', body, headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': signature } })).status
  }
  const say = (id, extra) => hook({ contacts: [{ wa_id: PHONE, profile: { name: 'Lucía' } }],
    messages: [{ id, from: PHONE, timestamp: '1790000000', type: 'text', text: { body: 'hola' }, ...extra }] })
  return { call, hook, say, sent, requests, whatsapp, url }
}
async function until(check) {
  for (let i = 0; i < 100; i++) { if (await check()) return; await delay(20) }
  assert.fail('No ocurrió a tiempo')
}
const business = {
  name: 'Imprenta Sol', description: 'Banners y lonas', phone: '', questions: 'medidas', rules: '',
  depositPercent: 40, deliveryDays: 3, validDays: 5, agentEnabled: true,
}

test('el webhook exige la frase de verificación y la firma de Meta', async t => {
  const f = await fixture(t, [])
  const verify = phrase => fetch(`${f.url}/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=${phrase}&hub.challenge=123`)
  assert.equal(await (await verify('frase')).text(), '123')
  assert.equal((await verify('otra')).status, 403)
  assert.equal(await f.hook({ messages: [] }, 'falso'), 401)
  assert.equal((await f.call('/orders')).data.length, 0)
})

test('configurar con IA no inventa precios y guarda un catálogo de cualquier rubro', async t => {
  const f = await fixture(t, [{ name: 'Imprenta Sol', description: 'Banners', questions: 'medidas', rules: '',
    products: [{ name: 'Banner', kind: 'material', unit: 'm²', price: 45.5 }, { name: 'Diseño', kind: 'servicio', unit: 'servicio' }] }])
  assert.equal((await f.call('/business')).data.configured, false)
  assert.equal((await f.call('/business/draft', 'POST', { text: '' })).status, 400)
  const { data } = await f.call('/business/draft', 'POST', { text: 'Banners a 45,50 el metro' })
  assert.deepEqual(data.products.map(p => p.price), [45.5, null])
  assert.equal((await f.call('/business', 'PUT', { ...business, products: [data.products[0]] })).data.configured, true)
  await f.call('/business', 'PUT', { ...business, products: [{ ...data.products[0], price: 50 }] })
  const catalog = (await f.call('/catalog')).data
  assert.deepEqual(catalog.map(p => [p.name, p.price]), [['Banner', 50]])
  assert.equal((await f.call('/catalog/' + catalog[0].id, 'DELETE')).status, 204)
  assert.equal((await f.call('/catalog')).data.length, 0)
})

test('del chat de WhatsApp al PDF enviado', async t => {
  const f = await fixture(t, [
    { reply: 'Te cuesta 90 Bs', ready: true, newRequest: false, title: 'Banner de 2 × 1 m', mediaNotes: [{ messageId: 'w2', text: 'dos metros por uno' }] },
    ({ parts }) => {
      const catalog = JSON.parse(parts[0].text.replace('CATÁLOGO: ', ''))
      assert.equal(catalog[0].price, undefined)
      return { title: 'Banner', understood: [{ label: 'Medidas', value: '2 × 1 m', source: 'audio' }], mediaNotes: [], lines: [
        { productId: catalog[0].id, name: 'x', unit: 'x', kind: 'material', factors: [2, 1.002], minimum: 0, note: 'Lona', origin: 'audio' },
        { productId: 'inventado', name: 'Instalación', unit: 'servicio', kind: 'servicio', factors: [1], minimum: 0, note: '', origin: 'supuesto' },
      ] }
    },
    { reply: 'Claro, lo revisamos.', ready: true, newRequest: true, title: 'Dos banners', mediaNotes: [] },
  ])
  await f.call('/business', 'PUT', { ...business, products: [{ name: 'Banner', kind: 'material', unit: 'm²', price: 45.5 }] })
  assert.equal(await f.say('w1'), 200)
  assert.equal(await f.say('w2', { type: 'audio', audio: { id: 'm1' } }), 200)
  assert.equal(await f.say('w1'), 200)
  await until(() => f.sent.length === 1)
  assert.doesNotMatch(f.sent[0].text, /90/)
  assert.equal(f.requests.length, 1)
  assert.ok(f.requests[0].parts.some(p => p.mimeType === 'audio/ogg'))
  await until(async () => (await f.call('/orders')).data[0].messages.length === 3)
  const [order] = (await f.call('/orders')).data
  assert.equal(order.customer, 'Lucía')
  assert.equal(order.title, 'Banner de 2 × 1 m')
  assert.equal(order.messages[1].text, 'dos metros por uno')
  assert.equal((await f.call('/media/w2')).data.toString(), 'audio')

  const q = (await f.call(`/orders/${order.id}/propose`, 'POST')).data
  assert.deepEqual(q.lines.map(l => [l.qty, l.unitPrice]), [[2, 45.5], [1, 0]])
  assert.equal(q.depositPercent, 40)
  const path = '/quotes/' + q.number
  assert.match((await f.call(path + '/send', 'POST')).data.message, /Instalación/)
  await f.call(path + '/lines', 'PUT', [q.lines[0], { ...q.lines[1], unitPrice: 30 }])
  assert.equal((await f.call(path + '/pdf')).data.subarray(0, 5).toString(), '%PDF-')

  f.whatsapp.fail = Object.assign(new Error('x'), { code: 131047 })
  const failed = await f.call(path + '/send', 'POST')
  assert.equal(failed.status, 502)
  assert.match(failed.data.message, /24 horas/)
  assert.equal((await f.call(path)).data.status, 'borrador')
  f.whatsapp.fail = null
  const both = await Promise.all([f.call(path + '/send', 'POST'), f.call(path + '/send', 'POST')])
  assert.ok(both.some(r => r.data.status === 'esperando'))
  assert.equal(f.sent.filter(s => s.pdf).length, 1)
  assert.match(f.sent[1].caption, /https:\/\/ejemplo\.test\/c\//)
  await f.hook({ statuses: [{ id: 'pdf-1', status: 'failed', errors: [{ code: 131047 }] }] })
  assert.equal((await f.call(path)).data.delivery.state, 'failed')
  const pub = (await f.call('/public/quotes/' + q.shareToken)).data
  assert.equal(pub.business.name, 'Imprenta Sol')
  assert.deepEqual([pub.transcript, pub.understood, pub.delivery], [undefined, [], undefined])

  await f.say('w3', { text: { body: 'Mejor que sean dos' } })
  await until(() => f.sent.length === 3)
  const orders = (await f.call('/orders')).data
  assert.deepEqual(orders.map(o => o.quoteNumber), ['COT-0002', 'COT-0001'])
})

test('si la IA falla, el cliente recibe un aviso una sola vez', async t => {
  const f = await fixture(t, [new Error('sin cuota'), new Error('sin cuota')])
  await f.say('a1')
  await until(() => f.sent.length === 1)
  await until(async () => (await f.call('/orders')).data[0].messages.length === 2)
  await f.say('a2')
  await until(() => f.requests.length === 2)
  await delay(100)
  assert.equal(f.sent.length, 1)
})

test('las cantidades las multiplica el código, no la IA', async () => {
  const line = extra => ({ productId: 'p', name: 'Banner', note: '', origin: 'calculo', minimum: 0, ...extra })
  const agent = createAgent(async () => ({ lines: [
    line({ factors: [3, 2, 2] }), line({ factors: [0.5, 0.8], minimum: 1 }), line({ factors: [] }), line({ factors: [-1, 2] }),
  ] }))
  const { lines } = await agent.propose({ business, products: [], messages: [], media: () => null })
  assert.deepEqual(lines.map(l => l.qty), [12, 1, 1, 1])
  assert.equal(lines[0].note, '3 × 2 × 2 = 12')
  assert.match(lines[2].note, /Revisa la cantidad/)
})
