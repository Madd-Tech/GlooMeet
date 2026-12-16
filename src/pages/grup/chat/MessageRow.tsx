import { useEffect, useRef, useState } from 'react'
import { Ellipsis, Pin } from 'lucide-react'
import { Avatar, Button, IconButton } from '../../../components/ui'
import type { GroupMemberDoc, MessageDoc } from '../../../features/groups'
import { chatSlot } from '../../../features/groups/chat/chatSlots'
import type { ChatContext } from '../../../features/groups/chat/chatTypes'
import { renderMessage } from '../../../features/groups/chat/messageRenderers'
import { formatJam } from '../../../lib/date'
import { cn } from '../../../lib/cn'

interface Props {
  context: ChatContext
  message: MessageDoc
  sender?: GroupMemberDoc
  start: boolean
  blocked: boolean
  failed: boolean
  retry: () => void
  discard: () => void
  cooldown: boolean
  openMenu: () => void
}

export function MessageRow({
  context,
  message: m,
  sender,
  start,
  blocked,
  failed,
  retry,
  discard,
  cooldown,
  openMenu,
}: Props) {
  const [revealed, setRevealed] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const origin = useRef({ x: 0, y: 0 })
  const stop = () => window.clearTimeout(timer.current)
  useEffect(() => stop, [])
  const mine = context.member.uid === m.senderId
  const name =
    sender?.displayName ??
    m.senderDisplayName ??
    (m.senderId === 'glooai' ? 'GlooAI' : 'Mantan anggota')
  const available = !m.deletedAt && !failed && !m.pending
  if (blocked && !revealed && !m.deletedAt)
    return (
      <Button variant="ghost" size="sm" onClick={() => setRevealed(true)}>
        Tampilkan pesan dari akun yang kamu blokir
      </Button>
    )
  return (
    <div
      className={cn(
        'group flex items-end gap-1',
        !m.deletedAt && !failed && 'message-enter',
        start ? 'mt-3' : 'mt-1',
        mine && 'flex-row-reverse',
      )}
    >
      {!mine && (
        <div className="w-8 shrink-0 self-start">
          {start && <Avatar size="sm" name={name} src={sender?.photoURL ?? m.senderPhotoURL} />}
        </div>
      )}
      <div
        className={cn(
          'min-w-0 max-w-[78%] rounded-card px-3.5 py-2.5 text-body shadow-soft [overflow-wrap:anywhere] md:max-w-[70%]',
          mine ? 'rounded-br-sm bg-pill text-pill-ink' : 'rounded-bl-sm bg-surface text-ink',
        )}
        onPointerDown={(e) => {
          if (!available || e.pointerType === 'mouse' || (e.target as Element).closest('a,button'))
            return
          stop()
          origin.current = { x: e.clientX, y: e.clientY }
          timer.current = window.setTimeout(openMenu, 500)
        }}
        onPointerMove={(e) => {
          if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 10) stop()
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onPointerLeave={stop}
        onContextMenu={(e) => {
          if (available && !(e.target as Element).closest('a')) {
            e.preventDefault()
            stop()
            openMenu()
          }
        }}
      >
        {start && !mine && <p className="m-0 mb-1 text-label font-semibold">{name}</p>}
        {m.deletedAt ? (
          <span className="text-small italic">
            {m.deletedByRole === 'moderator'
              ? 'Pesan ini dihapus moderator'
              : 'Pesan ini dihapus admin'}
          </span>
        ) : (
          renderMessage(context, m)
        )}
        <div className="num mt-1 flex flex-wrap items-center justify-end gap-1 text-caption">
          {failed && <span aria-hidden className="size-2 rounded-pill bg-current" />}
          {m.pinned && !m.deletedAt && <Pin aria-hidden className="size-3" />}
          {failed ? 'Gagal terkirim' : m.pending ? 'mengirim…' : null}
          <time dateTime={m.createdAt.toDate().toISOString()}>{formatJam(m.createdAt)}</time>
        </div>
        {available && chatSlot('messageFooter', { ...context, message: m })}
        {failed && (
          <div className="mt-1 flex flex-wrap gap-1">
            <Button size="sm" variant="secondary" disabled={cooldown} onClick={retry}>
              Kirim ulang
            </Button>
            <Button size="sm" variant="secondary" onClick={discard}>
              Hapus
            </Button>
          </div>
        )}
      </div>
      {available && (
        <IconButton
          label="Menu pesan"
          icon={<Ellipsis aria-hidden />}
          onClick={openMenu}
          className="self-center [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        />
      )}
    </div>
  )
}
