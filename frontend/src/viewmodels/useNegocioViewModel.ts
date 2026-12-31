import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { services } from '@/services'
import type { SetupFile } from '@/services/repositories'
import { round2, type Business, type ProductKind } from '@/models/types'
import { useAsync, useLoad } from './useAsync'
import { renameWorkshop } from './useSession'

export interface DraftRow { key: number; name: string; kind: ProductKind; unit: string; price: string }
interface Attachment extends SetupFile { name: string }

const MAX_TOTAL = 10 * 1024 * 1024
let nextKey = 0

const toBase64 = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'))
    reader.readAsDataURL(file)
  })

export function useNegocioViewModel() {
  const navigate = useNavigate()
  const [business, setBusiness] = useState<Business | null>(null)
  const [text, setText] = useState('')
  const [files, setFiles] = useState<Attachment[]>([])
  const [rows, setRows] = useState<DraftRow[]>([])
  const [recording, setRecording] = useState(false)
  const [saved, setSaved] = useState(false)
  const recorder = useRef<MediaRecorder | null>(null)
  const load = useLoad(async () => setBusiness(await services.business.get()), [])
  const reading = useAsync()
  const saving = useAsync()

  const patch = (p: Partial<Business>) => { setSaved(false); setBusiness((b) => b && { ...b, ...p }) }
  const patchRow = (key: number, p: Partial<DraftRow>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...p } : r)))
  const removeRow = (key: number) => setRows((rs) => rs.filter((r) => r.key !== key))
  const removeFile = (i: number) => setFiles((fs) => fs.filter((_, n) => n !== i))

  const addFiles = (list: File[]) =>
    reading.run(async () => {
      const added = await Promise.all(list.map(async (f) => ({ name: f.name, mimeType: f.type, data: await toBase64(f) })))
      const all = [...files, ...added]
      if (all.length > 6) throw new Error('Adjunta hasta 6 archivos.')
      if (all.reduce((s, f) => s + f.data.length * 0.75, 0) > MAX_TOTAL) throw new Error('Los archivos pesan más de 10 MB en total.')
      setFiles(all)
    })

  async function toggleRecording() {
    if (recording) return recorder.current?.stop()
    await reading.run(async () => {
      const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null)
      if (!stream) throw new Error('No se pudo usar el micrófono. Revisa el permiso del navegador.')
      const r = new MediaRecorder(stream)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        setRecording(false)
        const type = (r.mimeType || 'audio/webm').split(';')[0]
        addFiles([new File(chunks, 'Audio grabado', { type })])
      }
      recorder.current = r
      r.start()
      setRecording(true)
    })
  }

  async function read() {
    const d = await reading.run(() => services.business.draft(text, files.map(({ mimeType, data }) => ({ mimeType, data }))))
    if (!d) return
    setSaved(false)
    // Lo que ya escribió el dueño no se borra si la IA no encontró ese dato.
    setBusiness((b) => b && {
      ...b, name: d.name || b.name, description: d.description || b.description,
      questions: d.questions || b.questions, rules: d.rules || b.rules,
    })
    setRows((rs) => [...rs, ...d.products.map((p) => ({ ...p, key: nextKey++, price: p.price === null ? '' : String(p.price).replace('.', ',') }))])
    setText('')
    setFiles([])
  }

  const priceOf = (r: DraftRow) => round2(parseFloat(r.price.replace(',', '.')))
  const missing = rows.filter((r) => !(priceOf(r) > 0)).length

  async function save() {
    if (!business) return
    const first = !business.configured
    const products = rows.filter((r) => priceOf(r) > 0).map((r) => ({ name: r.name, kind: r.kind, unit: r.unit, price: priceOf(r) }))
    const result = await saving.run(() => services.business.save(business, products))
    if (!result) return
    setBusiness(result)
    setRows([])
    renameWorkshop(result.name)
    setSaved(true)
    if (first) navigate('/pedidos')
  }

  return {
    business, patch, text, setText, files, addFiles, removeFile, rows, patchRow, removeRow, missing,
    recording, toggleRecording, read, reading: reading.loading, save, saving: saving.loading, saved,
    error: load.error || reading.error || saving.error,
  }
}
