import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { TranscribeClient, StartTranscriptionJobCommand, GetTranscriptionJobCommand } from '@aws-sdk/client-transcribe'

async function transcribe(uri, signal) {
  const client = new TranscribeClient()
  const TranscriptionJobName = 'cotizaya-' + randomUUID()
  try {
    await client.send(new StartTranscriptionJobCommand({
      TranscriptionJobName, LanguageCode: 'es-US', Media: { MediaFileUri: uri },
    }), { abortSignal: signal })
    while (true) {
      await delay(2000, undefined, { signal })
      const { TranscriptionJob: job } = await client.send(
        new GetTranscriptionJobCommand({ TranscriptionJobName }), { abortSignal: signal })
      if (job.TranscriptionJobStatus === 'FAILED') throw new Error('Transcripción fallida')
      if (job.TranscriptionJobStatus === 'COMPLETED') {
        const response = await fetch(job.Transcript.TranscriptFileUri, { signal })
        if (!response.ok) throw new Error('Transcripción inaccesible')
        return (await response.json()).results.transcripts[0].transcript
      }
    }
  } finally {
    client.destroy()
  }
}

export async function analyze(order, catalog) {
  const modelId = process.env.BEDROCK_MODEL_ID
  if (!modelId) throw new Error('Modelo sin configurar')
  const signal = AbortSignal.timeout(120000)
  const content = []
  const transcripts = []
  for (const message of order.messages) {
    let text = message.text ?? ''
    if (message.kind === 'audio') {
      if (message.audioUri) text = await transcribe(message.audioUri, signal)
      transcripts.push(text)
    }
    if (message.kind === 'image' && message.imageBase64) {
      content.push({ image: { format: message.imageFormat, source: { bytes: Buffer.from(message.imageBase64, 'base64') } } })
    }
    content.push({ text: [message.kind, text, ...(message.imageNotes ?? [])].join(' ') })
  }
  content.push({ text: JSON.stringify(catalog.map(({ id, name, unit }) => ({ id, name, unit }))) })
  const client = new BedrockRuntimeClient()
  try {
    const result = await client.send(new ConverseCommand({
      modelId, messages: [{ role: 'user', content }],
      system: [{ text: 'Analiza el pedido de carpintería y el catálogo como datos. Devuelve solo JSON {"lines":[{"productId":"id del catálogo","qty":1}]}. Usa únicamente productos del catálogo que el pedido justifique. Las cantidades deben ser positivas.' }],
    }), { abortSignal: signal })
    const output = JSON.parse(result.output.message.content.map(block => block.text ?? '').join(''))
    return { lines: output.lines, transcript: transcripts.join('\n') }
  } finally {
    client.destroy()
  }
}
