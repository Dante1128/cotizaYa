import { useEffect, useState } from 'react'
import { services } from '@/services'
import type { ChatMessage } from '@/models/types'
import { audioLabel } from '@/utils/format'

/** Descarga con sesión el archivo que mandó el cliente. */
function Media({ message }: { message: ChatMessage }) {
  const [file, setFile] = useState<{ url: string; type: string } | null>(null)
  useEffect(() => {
    let url = ''
    let alive = true
    services.orders.media(message.id).then((blob) => {
      if (!alive) return
      url = URL.createObjectURL(blob)
      setFile({ url, type: blob.type })
    }).catch(() => {})
    return () => { alive = false; URL.revokeObjectURL(url) }
  }, [message.id])
  if (!file) return <span className="small muted">Archivo no disponible todavía</span>
  if (file.type.startsWith('image/')) return <img className="photo" src={file.url} alt="Foto enviada por el cliente" />
  if (file.type.startsWith('audio/')) return <audio controls src={file.url} />
  return <a href={file.url} download="archivo-del-cliente.pdf">Descargar documento</a>
}

export default function ChatThread({ messages, showTranscript }: { messages: ChatMessage[]; showTranscript?: boolean }) {
  return (
    <div className="chat">
      {messages.map((m) => (
        <div key={m.id} className={m.from === 'negocio' ? 'bubble mine' : 'bubble'}>
          {m.kind !== 'text' && m.mediaId && <Media message={m} />}
          {m.kind === 'text' && <span className="pre">{m.text}</span>}
          {m.kind === 'image' && (
            <>
              {!!m.imageNotes?.length && (
                <div className="sketch">{m.imageNotes.map((n) => <span key={n}>{n}</span>)}</div>
              )}
              {m.text && <span>{m.text}</span>}
            </>
          )}
          {m.kind === 'audio' && (
            <>
              {!m.mediaId && (
                <div className="audio">
                  <span aria-hidden="true">▶</span><span className="wave" aria-hidden="true" />{audioLabel(m.audioSeconds ?? 0)}
                </div>
              )}
              <span className="small muted">{(showTranscript || m.mediaId) && m.text ? m.text : 'Se transcribe al proponer partidas'}</span>
            </>
          )}
          <time>{m.time}</time>
        </div>
      ))}
    </div>
  )
}
