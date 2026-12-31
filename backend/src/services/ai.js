import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { setTimeout as delay } from 'node:timers/promises'

const TIMEOUT = 90000

/** Crea `generate({ system, parts, schema })`, que devuelve el JSON de la IA.
 *  parts: `{ text }` o `{ mimeType, data }` con data en base64. */
export function createAi(env = process.env) {
  const provider = env.AI_PROVIDER || 'gemini'
  if (provider === 'gemini') return request => gemini(env, request)
  if (provider === 'bedrock') return request => bedrock(env, request)
  throw new Error('AI_PROVIDER debe ser gemini o bedrock.')
}

async function gemini(env, { system, parts, schema }) {
  if (!env.GEMINI_API_KEY) throw new Error('Falta GEMINI_API_KEY en backend/.env.')
  // Si el modelo principal está saturado o sin cuota, prueba con el de respaldo.
  const models = [env.GEMINI_MODEL || 'gemini-3.8-flash', env.GEMINI_FALLBACK_MODEL || 'gemini-3.6-flash', 'gemini-3.5-flash-lite']
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: parts.map(p => p.data ? { inlineData: { mimeType: p.mimeType, data: p.data } } : { text: p.text }) }],
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema },
  })
  for (let attempt = 0; ; attempt++) {
    const last = attempt === models.length - 1
    let res
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${models[attempt]}:generateContent`, {
        method: 'POST', body, signal: AbortSignal.timeout(last ? 60000 : 25000),
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      })
    } catch (error) {
      if (last) throw error
      continue
    }
    if (res.ok) {
      const candidate = (await res.json()).candidates?.[0]
      return JSON.parse((candidate?.content?.parts ?? []).filter(p => !p.thought).map(p => p.text ?? '').join(''))
    }
    if (!last && [429, 500, 503].includes(res.status)) {
      await delay(1000)
      continue
    }
    const detail = (await res.json().catch(() => null))?.error?.message ?? ''
    throw new Error(`Gemini respondió ${res.status}. ${detail}`.slice(0, 400))
  }
}

async function bedrock(env, { system, parts, schema }) {
  const client = new BedrockRuntimeClient()
  const content = parts.map((p, i) => {
    if (!p.data) return { text: p.text }
    const bytes = Buffer.from(p.data, 'base64')
    if (p.mimeType.startsWith('image/')) return { image: { format: p.mimeType.slice(6), source: { bytes } } }
    if (p.mimeType === 'application/pdf') return { document: { format: 'pdf', name: 'documento-' + i, source: { bytes } } }
    // Nova Lite no recibe audio.
    return { text: '[Audio que no se pudo escuchar: pide que lo escriban]' }
  })
  try {
    const result = await client.send(new ConverseCommand({
      modelId: env.BEDROCK_MODEL_ID || 'amazon.nova-lite-v1:0',
      messages: [{ role: 'user', content }],
      system: [{ text: system + '\nResponde solo con JSON válido que cumpla este esquema: ' + JSON.stringify(schema) }],
    }), { abortSignal: AbortSignal.timeout(TIMEOUT) })
    const text = result.output.message.content.map(block => block.text ?? '').join('')
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
  } finally {
    client.destroy()
  }
}
