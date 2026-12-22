import type { ChatMessage } from '@/models/types'
import { audioLabel } from '@/utils/format'

export default function ChatThread({ messages, showTranscript }: { messages: ChatMessage[]; showTranscript?: boolean }) {
  return (
    <div className="chat">
      {messages.map((m) => (
        <div key={m.id} className="bubble">
          {m.kind === 'text' && m.text}
          {m.kind === 'image' && (
            <>
              <div className="sketch" role="img" aria-label="Dibujo enviado por el cliente">
                {m.imageNotes?.map((n) => <span key={n}>{n}</span>)}
              </div>
              {m.text && <span>{m.text}</span>}
            </>
          )}
          {m.kind === 'audio' && (
            <>
              <div className="audio">
                <span aria-hidden="true">▶</span><span className="wave" aria-hidden="true" />{audioLabel(m.audioSeconds ?? 0)}
              </div>
              <span className="small muted">{showTranscript ? m.text : 'Se transcribe al proponer partidas'}</span>
            </>
          )}
          <time>{m.time}</time>
        </div>
      ))}
    </div>
  )
}
