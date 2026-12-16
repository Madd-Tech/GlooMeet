import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { ChevronRight, MessagesSquare, Reply } from 'lucide-react'
import { Avatar, Button, Card, IconButton, Sheet } from '../../../components/ui'
import { formatJam } from '../../../lib/date'
import { cn } from '../../../lib/cn'
import type { GroupMember, Message, Thread } from '../../../types'
import type { ChatSlots, ChatContext } from '../../groups/chat/chatTypes'
import { useMySanction } from '../../moderation'
import { canStartThread } from '../../messaging/messagingRules'
import { useMarkReadOnView } from '../../readState'
import { useThreadList } from '../useThreadList'
import { threadPath, visibleThreads } from '../threadLinks'
import { AIIdentity } from './AIIdentity'

interface Index {
  threads: Map<string, Thread>
  members: Map<string, GroupMember>
  loading: boolean
  error: Error | null
}
const Threads = createContext<Index | null>(null)

/** Kueri dimulai saat grup dibuat supaya hitungan header mencakup utas di luar halaman pesan. */
export function ChatThreads({
  context,
  messages,
  members,
  blocked,
  children,
}: {
  context: ChatContext
  messages: Message[]
  members: GroupMember[]
  blocked: ReadonlySet<string>
  children: ReactNode
}) {
  const { group } = context
  const query = useMemo(
    () => ({ kind: 'chat' as const, groupId: group.id, since: group.createdAt }),
    [group.id, group.createdAt],
  )
  const { threads, loading, error } = useThreadList(query)
  const index = useMemo(
    () => ({
      threads: new Map(visibleThreads(threads, messages, blocked).map((t) => [t.id, t])),
      members: new Map(members.filter((m) => !blocked.has(m.uid)).map((m) => [m.uid, m])),
      loading,
      error,
    }),
    [threads, messages, members, blocked, loading, error],
  )
  const last = messages.findLast((m) => !m.deletedAt && !blocked.has(m.senderId))
  useMarkReadOnView(`group:${group.id}`, last?.createdAt)
  return <Threads value={index}>{children}</Threads>
}

/** Daftar ringkas sesuai tombol header di prototipe. */
export function ThreadHeader() {
  const index = useContext(Threads)
  const [open, setOpen] = useState(false)
  if (!index) return null
  const { threads, members, loading, error } = index
  const count = threads.size
  return (
    <>
      <IconButton
        label={loading || error ? 'Utas di grup ini' : `Utas di grup ini, ${count} utas`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        icon={
          <span className="relative">
            <MessagesSquare aria-hidden />
            {count > 0 && (
              <span
                aria-hidden
                className="num absolute -top-2 -right-2 flex h-5 min-w-5 items-center justify-center rounded-pill bg-acc px-1 text-caption font-semibold text-acc-ink ring-2 ring-surface"
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </span>
        }
      />
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={
          <span className="flex items-baseline justify-between gap-3">
            Utas di grup ini
            {!error && !loading && (
              <span className="num text-small font-normal text-muted">{count} utas</span>
            )}
          </span>
        }
        description="Semua anggota bisa membuka utas dan ikut membalas."
      >
        {loading ? (
          <p role="status">Memuat utas…</p>
        ) : error ? (
          <p role="alert" className="text-small text-err">
            Daftar utas belum bisa dimuat.
          </p>
        ) : count === 0 ? (
          <p className="text-small text-muted">
            Belum ada utas. Pilih “Balas di utas” dari menu pesan untuk memulai.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {Array.from(threads.values(), (t) => {
              const author = members.get(t.createdBy)?.displayName.split(' ')[0] ?? 'anggota'
              return (
                <li key={t.id}>
                  <Card
                    padding="sm"
                    className="flex items-center gap-3 rounded-tile bg-bg shadow-none"
                    to={threadPath(t.groupId, t.id)}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-field bg-surface">
                      <MessagesSquare aria-hidden className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-medium">{t.title}</span>
                      <span className="num block text-small text-muted">
                        {t.kind === 'glooai' ? 'Ditanya' : 'Dimulai'} {author} · {t.replyCount}{' '}
                        balasan{t.lastReplyAt && ' · terakhir ' + formatJam(t.lastReplyAt)}
                        {t.status === 'resolved' && ' · Selesai'}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
      </Sheet>
    </>
  )
}

export function ThreadAction({ group, member, message, close }: ChatSlots['messageActions']) {
  const index = useContext(Threads)
  const access = useMySanction()
  if (!index || index.error || index.loading || message.pending || message.deletedAt) return null
  const thread = index.threads.get(message.id)
  if (
    !thread &&
    (access.loading || access.error || !canStartThread(message, member, access.sanction))
  )
    return null
  return (
    <Button
      variant="ghost"
      leftIcon={<Reply aria-hidden />}
      to={threadPath(group.id, message.id)}
      onClick={close}
    >
      {thread ? 'Buka utas' : 'Balas di utas'}
    </Button>
  )
}

function Summary({ thread: t, mine = false }: { thread: Thread; mine?: boolean }) {
  const index = useContext(Threads)
  const people = t.participantUids.flatMap((uid) => index?.members.get(uid) ?? []).slice(0, 3)
  return (
    <span
      className={cn(
        '@container num flex min-h-11 items-center gap-1 border-t pt-2 text-caption',
        mine ? 'border-current/20' : 'border-line',
      )}
    >
      {people.length > 0 && (
        <span className="flex -space-x-2" aria-hidden>
          {people.map((p) => (
            <Avatar
              key={p.uid}
              name={p.displayName}
              src={p.photoURL}
              size="xs"
              className={cn('rounded-pill ring-2', mine ? 'ring-pill' : 'ring-surface')}
            />
          ))}
        </span>
      )}
      <span className="min-w-0 grow font-medium">Buka utas · {t.replyCount} balasan</span>
      {(t.status === 'resolved' || t.lastReplyAt) && (
        <span className={cn('text-caption', !mine && 'text-muted')}>
          {t.status === 'resolved'
            ? 'Selesai'
            : t.lastReplyAt && (
                <>
                  <span className="hidden @[310px]:inline">terakhir </span>
                  {formatJam(t.lastReplyAt)}
                </>
              )}
        </span>
      )}
      <ChevronRight aria-hidden className="size-4 shrink-0" />
    </span>
  )
}

export function ThreadFooter({ message, member }: ChatSlots['messageFooter']) {
  const thread = useContext(Threads)?.threads.get(message.id)
  if (!thread || message.type !== 'text') return null
  return (
    <Card
      to={threadPath(thread.groupId, thread.id)}
      padding="none"
      aria-label={`Buka utas ${thread.title}, ${thread.replyCount} balasan`}
      className="mt-2 min-w-0 rounded-sm bg-transparent text-current shadow-none hover:shadow-none"
    >
      <Summary thread={thread} mine={message.senderId === member.uid} />
    </Card>
  )
}

/** Biarkan registry B merender pesan selain jawaban berutas. */
export function ThreadPreview({ message, children }: { message: Message; children: ReactNode }) {
  const thread = useContext(Threads)?.threads.get(message.id)
  if (message.type !== 'glooai' || !thread || message.deletedAt) return children
  return (
    <div className="mt-3">
      <AIIdentity message={message} preview />
      <div className="ml-10">
        <Card
          to={threadPath(thread.groupId, thread.id)}
          aria-label={`Buka utas ${thread.title}, ${thread.replyCount} balasan`}
          className="mt-1 rounded-tl-sm pb-2"
        >
          <span className="flex items-center gap-1.5 text-small font-medium">
            <MessagesSquare aria-hidden className="size-4 shrink-0 text-acc" />
            <span className="truncate">{thread.title}</span>
          </span>
          <span className="my-2 line-clamp-3 text-body [overflow-wrap:anywhere]">
            {message.text}
          </span>
          <Summary thread={thread} />
        </Card>
        <p className="mt-1.5 mb-0 text-caption text-muted">
          Jawaban AI bisa keliru. Lanjutannya di utas supaya chat grup tetap rapi.
        </p>
      </div>
    </div>
  )
}
