import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '../../components/ui'
import { useAuth } from '../../features/auth'
import { canSendMessage, useGroup, useGroupMembers, useGroupMessages } from '../../features/groups'
import type { ChatContext } from '../../features/groups/chat/chatTypes'
import { SanctionBanner, useBlockedUsers } from '../../features/moderation'
import { registerMessageRenderer } from '../../features/groups/chat/messageRenderers'
import { useChatConnection } from '../../features/groups/chat/useChatConnection'
import { useChatHighlights } from '../../features/groups/chat/useChatHighlights'
import { useMessageOutbox } from '../../features/groups/chat/useMessageOutbox'
import { ChatThreads } from '../../features/threads/components/ChatThreads'
import { withThreadExamples } from '../../features/threads/withThreadExamples'
import { ChatHeader } from './chat/ChatHeader'
import { ChatHighlights } from './chat/ChatHighlights'
import { ChatLoading, ChatUnavailable } from './chat/ChatStates'
import { MessageList } from './chat/MessageList'
import { MessageComposer } from './chat/MessageComposer'
import { TextMessageBubble } from './chat/TextMessageBubble'

registerMessageRenderer('text', TextMessageBubble)
import.meta.glob('../../features/*/chatExtensions/*.ts', { eager: true })

export default function ChatGrup() {
  const { grupId = '' } = useParams()
  const { firebaseUser, profile } = useAuth()
  const [attempt, setAttempt] = useState(0)
  return (
    <ChatAccess
      key={[grupId, firebaseUser?.uid, profile?.accountMode, attempt].join(':')}
      id={grupId}
      retry={() => setAttempt((n) => n + 1)}
    />
  )
}

type Chat = ReturnType<typeof useGroupMessages>
function ChatAccess({ id, retry }: { id: string; retry: () => void }) {
  const group = useGroup(id)
  const chat = useGroupMessages(id)
  const [wasMember, setWasMember] = useState(false)
  if (chat.member && !wasMember) setWasMember(true)
  if (wasMember && !chat.member) return <ChatUnavailable retry={retry} removed />
  if (group.loading || chat.accessLoading) return <ChatLoading />
  const error = group.error ?? chat.error
  if (error || !group.group || !chat.member || !chat.mode) {
    const denied = error && 'code' in error && error.code === 'permission-denied'
    return <ChatUnavailable retry={retry} error={!!error && !denied} />
  }
  return <Room context={{ group: group.group, member: chat.member }} chat={chat} retry={retry} />
}

function Room({ context, chat, retry }: { context: ChatContext; chat: Chat; retry: () => void }) {
  const { group, member } = context
  const online = useChatConnection()
  const members = useGroupMembers(group.id)
  const highlights = useChatHighlights(group.id, chat.mode!, member.uid)
  const { blockedUids: blocked } = useBlockedUsers()
  const { blockers } = highlights
  const messages = withThreadExamples(group.id, member.accountMode, chat.messages)
  const outbox = useMessageOutbox(context, blockers.error ? null : blockers.data, messages)
  const [now, setNow] = useState(() => Date.now())
  const until = blockers.data?.sanction?.until
  useEffect(() => {
    if (!until) return
    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, until.toMillis() - Date.now() + 1),
    )
    return () => window.clearTimeout(timeout)
  }, [until])
  return (
    <ChatThreads context={context} members={members.members} messages={messages} blocked={blocked}>
      <ChatHeader context={context} />
      {!online && (
        <p role="status" className="m-0 bg-hl-soft px-4 py-2 text-small text-ink">
          Tidak terhubung. Pesan akan dikirim saat koneksi kembali.
        </p>
      )}
      <ChatHighlights
        note={highlights.note?.text}
        pins={highlights.pins}
        error={highlights.error}
        blocked={blocked}
      />
      {members.error && (
        <p role="alert" className="px-4 text-small text-err">
          Nama anggota belum bisa dimuat.
        </p>
      )}
      {chat.loading ? (
        <ChatLoading />
      ) : (
        <MessageList
          context={context}
          chat={chat}
          members={members.members}
          outbox={outbox}
          blocked={blocked}
        />
      )}
      {blockers.error ? (
        <Button onClick={retry}>Coba lagi memuat izin kirim</Button>
      ) : blockers.loading ? (
        <p role="status" className="px-4 text-muted">
          Memeriksa izin kirim…
        </p>
      ) : blockers.data && canSendMessage(member, blockers.data.sanction, now) ? (
        <>
          <SanctionBanner className="mx-4 mb-2 shrink-0" />
          <MessageComposer context={context} send={outbox.send} cooldown={outbox.cooldown} />
        </>
      ) : (
        <div className="shrink-0 border-t border-line bg-surface px-4 py-3">
          <SanctionBanner />
        </div>
      )}
    </ChatThreads>
  )
}
