import { useLayoutEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { IconButton, Textarea } from '../../../components/ui'
import { chatSlot } from '../../../features/groups/chat/chatSlots'
import type { ChatContext } from '../../../features/groups/chat/chatTypes'
import { MESSAGE_MAX } from '../../../features/groups/serviceGuards'

interface Props {
  context: ChatContext
  send: (text: string) => boolean
  cooldown: boolean
}

export function MessageComposer({ context, send, cooldown }: Props) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('')
  useLayoutEffect(() => {
    const el = input.current
    if (!el) return
    function resize(field: HTMLTextAreaElement) {
      field.style.height = 'auto'
      field.style.height = field.scrollHeight + field.offsetHeight - field.clientHeight + 'px'
    }
    resize(el)
    const onResize = () => resize(el)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [text])
  function submit() {
    if (!cooldown && send(text)) {
      setText('')
      input.current?.focus()
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="flex shrink-0 items-end gap-2 border-t border-line bg-surface px-4 py-3"
    >
      {chatSlot('composerAI', {
        ...context,
        insertText: (value) => setText((current) => (current + value).slice(0, MESSAGE_MAX)),
      })}
      {chatSlot('composerAttachment', context)}
      <Textarea
        label="Tulis pesan"
        rows={1}
        maxLength={MESSAGE_MAX}
        ref={input}
        containerClassName="min-w-0 flex-1"
        className="max-h-[calc(5lh+var(--spacing)*6)] min-h-11 rounded-tile bg-surface-2 py-2.5"
        value={text}
        onChange={(e) => setText(e.target.value)}
        hint={
          text.length >= 1800 ? (
            <span className="num">
              {text.length}/{MESSAGE_MAX} karakter
            </span>
          ) : undefined
        }
        onKeyDown={(e) => {
          if (
            e.key === 'Enter' &&
            !e.shiftKey &&
            !e.nativeEvent.isComposing &&
            window.matchMedia('(pointer:fine), (min-width:64rem)').matches
          ) {
            e.preventDefault()
            if (!e.repeat) submit()
          }
        }}
      />
      <IconButton
        type="submit"
        label="Kirim pesan"
        disabled={!text.trim() || cooldown}
        className="mb-1 bg-pill text-pill-ink disabled:bg-track"
        icon={<Send aria-hidden />}
      />
    </form>
  )
}
