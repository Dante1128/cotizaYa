import { createHmac, timingSafeEqual } from 'node:crypto'

const MAX_MEDIA = 8 * 1024 * 1024

export function createWhatsApp(env = process.env) {
  const phoneId = env.WHATSAPP_PHONE_NUMBER_ID
  const token = env.WHATSAPP_TOKEN
  const base = 'https://graph.facebook.com/' + (env.WHATSAPP_API_VERSION || 'v27.0') + '/'

  async function call(path, options = {}) {
    const res = await fetch(base + path, {
      ...options, headers: { Authorization: 'Bearer ' + token, ...options.headers }, signal: AbortSignal.timeout(30000),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw Object.assign(new Error(data.error?.message ?? 'Error ' + res.status), { code: data.error?.code, http: res.status })
    return data
  }
  const send = async (to, message) => (await call(phoneId + '/messages', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, ...message }),
  })).messages?.[0]?.id

  return {
    phoneId,
    configured: Boolean(phoneId && token),
    verifyToken: env.WHATSAPP_VERIFY_TOKEN,
    hasSecret: Boolean(env.WHATSAPP_APP_SECRET),
    /** Comprueba que el webhook lo firmó Meta. */
    validSignature(raw, header) {
      const expected = Buffer.from('sha256=' + createHmac('sha256', env.WHATSAPP_APP_SECRET).update(raw).digest('hex'))
      const received = Buffer.from(header ?? '')
      return expected.length === received.length && timingSafeEqual(expected, received)
    },
    sendText: (to, body) => send(to, { type: 'text', text: { body: body.slice(0, 4096) } }),
    async sendPdf(to, pdf, filename, caption) {
      const form = new FormData()
      form.set('messaging_product', 'whatsapp')
      form.set('type', 'application/pdf')
      form.set('file', new Blob([pdf], { type: 'application/pdf' }), filename)
      const { id } = await call(phoneId + '/media', { method: 'POST', body: form })
      return send(to, { type: 'document', document: { id, filename, caption } })
    },
    async download(mediaId) {
      const info = await call(encodeURIComponent(mediaId))
      if (info.file_size > MAX_MEDIA) throw new Error('Archivo demasiado grande')
      const res = await fetch(info.url, { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(30000) })
      if (!res.ok) throw new Error('No se pudo descargar el archivo')
      return { mimeType: info.mime_type.split(';')[0].trim(), data: Buffer.from(await res.arrayBuffer()).toString('base64') }
    },
  }
}

/** Explica al dueño los errores más comunes de Meta. */
export function whatsappError(error) {
  const code = Number(error?.code)
  if (error?.http === 401 || code === 190) return 'El token de WhatsApp venció o no es válido. Genera otro en Meta y ponlo en backend/.env.'
  if (code === 131047) return 'Pasaron más de 24 horas desde el último mensaje del cliente. Pídele que te escriba y vuelve a enviar.'
  if (code === 131030) return 'Con el número de prueba, primero registra el celular del cliente como destinatario en Meta.'
  return 'WhatsApp no aceptó el envío: ' + (error?.message ?? 'error desconocido')
}
