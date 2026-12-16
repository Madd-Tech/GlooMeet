import { useState } from 'react'
import { ChevronDown, Pin } from 'lucide-react'
import { Button } from '../../../components/ui'
import type { MessageDoc } from '../../../features/groups'

interface Props {
  note?: string
  pins: MessageDoc[]
  blocked: ReadonlySet<string>
  error: Error | null
}
export function ChatHighlights({ note, pins, blocked, error }: Props) {
  const [open, setOpen] = useState(false)
  const visible = pins.filter((m) => !blocked.has(m.senderId) && !m.deletedAt)
  if (!note && !visible.length && !error) return null
  return (
    <section className="max-h-[30dvh] shrink-0 overflow-y-auto border-b border-line bg-surface-2 px-4">
      <Button
        fullWidth
        size="sm"
        variant="ghost"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="justify-start px-0"
        leftIcon={<Pin aria-hidden />}
        rightIcon={<ChevronDown aria-hidden className={open ? 'rotate-180' : ''} />}
      >
        <span className="min-w-0 flex-1 truncate text-left">
          {note ? 'Catatan grup' : 'Pesan disematkan'}
          {visible.length ? ' · ' + visible.length + ' pin' : ''}
        </span>
      </Button>
      {open && (
        <div className="flex flex-col gap-2 pb-3 text-small whitespace-pre-wrap [overflow-wrap:anywhere]">
          {note && <p className="m-0">{note}</p>}
          {visible.map((m) => (
            <p key={m.id} className="m-0 rounded-field border-l-2 border-acc bg-surface p-3">
              {m.type === 'text' ? m.text : 'Pesan ini belum didukung di versi ini'}
            </p>
          ))}
          {error && (
            <span role="alert" className="text-err">
              Catatan atau pin belum bisa dimuat.
            </span>
          )}
        </div>
      )}
    </section>
  )
}
