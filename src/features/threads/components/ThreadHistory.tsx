import { useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { Button, Card, Sheet } from '../../../components/ui'
import type { Message, Thread } from '../../../types'
import type { ChatContext } from '../../groups/chat/chatTypes'
import type { GroupMemberDoc } from '../../groups'
import { groupRows } from '../../groups/chat/messageGrouping'
import { useChatScroll } from '../../groups/chat/useChatScroll'
import { renderMessage } from '../../groups/chat/messageRenderers'
import { MessageRow } from '../../../pages/grup/chat/MessageRow'
import { useThreadMessages } from '../useThreadMessages'
import { useMarkReadOnView } from '../../readState'
import { deleteThreadReply } from '../service'
import { AIIdentity } from './AIIdentity'
import { formatJam } from '../../../lib/date'

interface Props {
  context: ChatContext
  root: Message
  question?: Message
  thread: Thread | null
  members: GroupMemberDoc[]
  blocked: ReadonlySet<string>
  canWrite: boolean
}
function Original({ message, context }: { message: Message; context: ChatContext }) {
  if (message.type === 'glooai')
    return (
      <div className="mt-3">
        <AIIdentity message={message} />
        <Card className="mt-1 ml-10 rounded-tl-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
          {message.text}
        </Card>
        <p className="mt-1 ml-10 text-caption text-muted">
          Jawaban AI bisa keliru. Cek lagi dengan modul atau tanya anggota grup.
        </p>
      </div>
    )
  return (
    <Card className="mb-2 rounded-bl-sm">
      <div className="mb-1 flex items-center justify-between gap-2 text-label">
        <strong>{message.senderDisplayName ?? 'Anggota grup'}</strong>
        <time className="num text-muted">{formatJam(message.createdAt)}</time>
      </div>
      {renderMessage(context, message)}
    </Card>
  )
}
const noop = () => {}
export function ThreadHistory({
  context,
  root,
  question,
  thread,
  members,
  blocked,
  canWrite,
}: Props) {
  const replies = useThreadMessages(context.group.id, thread?.id)
  const { messages } = replies
  const { viewport, onScroll, older, unread, jump } = useChatScroll(messages, replies)
  const [selected, setSelected] = useState<string>()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const target = messages.find((m) => m.id === selected && !m.deletedAt)
  const senders = new Map(members.map((m) => [m.uid, m]))
  const admin = canWrite && context.member.role !== 'member'
  useMarkReadOnView(
    thread ? `thread:${thread.groupId}:${thread.id}` : undefined,
    messages.at(-1)?.createdAt,
  )
  async function remove() {
    if (!target || !thread || !admin || busy) return
    setBusy(true)
    try {
      await deleteThreadReply(thread.groupId, thread.id, target.id)
      setSelected(undefined)
    } catch {
      setError('Balasan belum bisa dihapus. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={viewport}
        onScroll={onScroll}
        tabIndex={0}
        role="region"
        aria-label="Riwayat utas"
        className="h-full overflow-y-auto overscroll-contain px-4 py-3 [overflow-anchor:none]"
      >
        {question && !question.deletedAt && !blocked.has(question.senderId) && (
          <Original context={context} message={question} />
        )}
        <Original context={context} message={root} />
        <div className="num my-4 flex items-center gap-3 text-label text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          {thread?.replyCount ? thread.replyCount + ' balasan' : 'Belum ada balasan'}
        </div>
        {replies.error ? (
          <p role="alert" className="text-small text-err">
            Balasan belum bisa dimuat.
          </p>
        ) : replies.loading ? (
          <p role="status">Memuat balasan…</p>
        ) : null}
        {replies.hasMore && (
          <Button variant="ghost" size="sm" fullWidth loading={replies.loadingMore} onClick={older}>
            Muat balasan sebelumnya
          </Button>
        )}
        <ol className="m-0 list-none p-0">
          {groupRows(messages).map(({ message: m, start, separator }, i) => (
            <li key={m.id} data-message={m.id}>
              {!!i && separator && (
                <p className="my-3 text-center text-caption text-muted">{separator}</p>
              )}
              {m.type === 'glooai' && !m.deletedAt && !blocked.has(m.senderId) ? (
                <Original context={context} message={m} />
              ) : (
                <MessageRow
                  context={context}
                  message={m}
                  start={start}
                  sender={senders.get(m.senderId)}
                  blocked={blocked.has(m.senderId)}
                  failed={false}
                  cooldown={false}
                  retry={noop}
                  discard={noop}
                  openMenu={() => {
                    setSelected(m.id)
                    setConfirming(false)
                    setError('')
                  }}
                />
              )}
            </li>
          ))}
        </ol>
      </div>
      {unread && (
        <Button
          className="absolute right-4 bottom-3 shadow-pop"
          size="sm"
          onClick={jump}
          rightIcon={<ArrowDown aria-hidden />}
        >
          Balasan baru
        </Button>
      )}
      <Sheet
        open={!!target}
        title={confirming ? 'Hapus balasan ini?' : 'Menu balasan'}
        onClose={() => {
          if (!busy) setSelected(undefined)
        }}
      >
        <div className="grid gap-2">
          {!confirming && target?.type === 'text' && (
            <Button
              variant="ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(target.text)
                  setSelected(undefined)
                } catch {
                  setError('Teks belum bisa disalin.')
                }
              }}
            >
              Salin teks
            </Button>
          )}
          {admin && !confirming && (
            <Button variant="danger" onClick={() => setConfirming(true)}>
              Hapus balasan
            </Button>
          )}
          {admin && confirming && (
            <>
              <p>Isi balasan akan disembunyikan dari semua anggota grup.</p>
              <Button variant="secondary" disabled={busy} onClick={() => setConfirming(false)}>
                Batalkan
              </Button>
              <Button variant="danger" loading={busy} onClick={remove}>
                Hapus balasan
              </Button>
            </>
          )}
          {error && (
            <p role="alert" className="text-small text-err">
              {error}
            </p>
          )}
        </div>
      </Sheet>
    </div>
  )
}
