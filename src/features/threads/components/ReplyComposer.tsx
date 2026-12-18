import { useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { IconButton, Textarea } from '../../../components/ui'
import { MESSAGE_MAX } from '../../groups/serviceGuards'
import { replyInThread, startThreadWithReply } from '../service'

export function ReplyComposer({
  groupId,
  id,
  existing,
}: {
  groupId: string
  id: string
  existing: boolean
}) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  async function send() {
    if (!text.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      await (existing ? replyInThread : startThreadWithReply)(groupId, id, text)
      setText('')
      field.current?.focus()
    } catch {
      setError('Balasan belum terkirim. Periksa koneksi dan izin kirim kamu, lalu coba lagi.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void send()
      }}
      className="flex shrink-0 items-end gap-2 border-t border-line bg-surface px-4 py-3"
    >
      <Textarea
        ref={field}
        label="Balas di utas"
        placeholder="Tulis balasan…"
        rows={1}
        readOnly={busy}
        maxLength={MESSAGE_MAX}
        className="min-h-11 max-h-32 rounded-tile bg-surface-2 py-2.5 [field-sizing:content]"
        containerClassName="min-w-0 flex-1"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setError('')
        }}
        error={error}
        onKeyDown={(e) => {
          if (
            e.key === 'Enter' &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing &&
            window.matchMedia('(pointer:fine), (min-width:64rem)').matches
          ) {
            e.preventDefault()
            if (!e.repeat) void send()
          }
        }}
      />
      <IconButton
        label="Kirim balasan"
        icon={<Send aria-hidden />}
        type="submit"
        disabled={!text.trim() || busy}
        className="mb-1 rounded-tile bg-pill text-pill-ink hover:bg-pill disabled:bg-track"
      />
    </form>
  )
}
