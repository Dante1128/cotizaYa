import { randomUUID } from 'node:crypto'
import { amount, label, productFields, requireThat } from './validation.js'

const FILE_TYPES = /^(image\/(jpeg|png|webp)|application\/pdf|audio\/[\w.+-]+)$/
const optional = (value, max, field) => {
  requireThat(value === undefined || (typeof value === 'string' && value.length <= max), 'Revisa el campo ' + field + '.')
  return (value ?? '').trim()
}
const whole = (value, min, max, field) => {
  requireThat(Number.isInteger(value) && value >= min && value <= max, 'Revisa ' + field + '.')
  return value
}

/** Perfil guardado o valores iniciales. */
export function getBusiness(store, config) {
  return store.get('business', 'main') ?? {
    name: config.workshop, description: '', phone: '', questions: '', rules: '',
    depositPercent: 50, deliveryDays: config.deliveryDays ?? 6, validDays: 7, agentEnabled: true, configured: false,
  }
}

export function businessController(store, config, agent) {
  return {
    get: (req, res) => res.json(getBusiness(store, config)),

    async draft(req, res) {
      const text = optional(req.body?.text, 20000, 'descripción')
      const files = req.body?.files ?? []
      requireThat(Array.isArray(files) && files.length <= 6, 'Adjunta hasta 6 archivos.')
      const valid = files.map(f => {
        const mimeType = typeof f?.mimeType === 'string' ? f.mimeType.split(';')[0] : ''
        requireThat(FILE_TYPES.test(mimeType) && typeof f.data === 'string' && f.data, 'Usa fotos JPG, PNG o WebP, PDF o audio.')
        return { mimeType, data: f.data }
      })
      requireThat(text || valid.length, 'Cuéntanos qué vendes o adjunta tu lista de precios.')
      let result
      try {
        result = await agent.draftSetup({ text, files: valid })
      } catch (error) {
        console.error('Configuración con IA:', error.message)
        requireThat(false, 'La IA no pudo leer la información. Intenta otra vez en un minuto o completa los datos a mano.', 502)
      }
      const word = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : ''
      res.json({
        name: word(result.name, 200), description: word(result.description, 500),
        questions: word(result.questions, 1000), rules: word(result.rules, 2000),
        products: (Array.isArray(result.products) ? result.products : []).filter(p => word(p?.name, 500)).slice(0, 300).map(p => ({
          name: word(p.name, 500), kind: p.kind === 'servicio' ? 'servicio' : 'material', unit: word(p.unit, 50) || 'unidad',
          price: Number.isFinite(p.price) && p.price > 0 && p.price <= 1000000 ? Math.round(p.price * 100) / 100 : null,
        })),
      })
    },

    /** Guarda el perfil y agrega o actualiza productos por nombre y unidad. */
    save(req, res) {
      const b = req.body ?? {}
      const products = b.products ?? []
      requireThat(Array.isArray(products) && products.length <= 300, 'Guarda hasta 300 productos a la vez.')
      const fields = products.map(productFields)
      const business = {
        name: label(b.name, 'nombre del negocio'), description: optional(b.description, 500, 'descripción'),
        phone: optional(b.phone, 30, 'teléfono'), questions: optional(b.questions, 1000, 'qué preguntar'),
        rules: optional(b.rules, 2000, 'reglas'),
        depositPercent: amount(b.depositPercent, 'el anticipo'), deliveryDays: whole(b.deliveryDays, 1, 365, 'los días de entrega'),
        validDays: whole(b.validDays, 1, 365, 'los días de validez'), agentEnabled: b.agentEnabled !== false, configured: true,
      }
      requireThat(business.depositPercent <= 100, 'El anticipo no puede pasar de 100 %.')
      res.json(store.transaction(() => {
        const key = p => (p.name + '|' + p.unit).toLowerCase()
        const known = new Map(store.list('product').map(p => [key(p), p.id]))
        for (const p of fields) {
          const id = known.get(key(p)) ?? randomUUID()
          known.set(key(p), id)
          store.put('product', id, { id, ...p })
        }
        return store.put('business', 'main', business)
      }))
    },
  }
}
