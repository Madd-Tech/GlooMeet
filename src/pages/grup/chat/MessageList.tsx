import { useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { Button } from '../../../components/ui'
import type { GroupMemberDoc, UseGroupMessagesResult } from '../../../features/groups'
import { groupRows } from '../../../features/groups/chat/messageGrouping'
import { useChatScroll } from '../../../features/groups/chat/useChatScroll'
import type { ChatContext } from '../../../features/groups/chat/chatTypes'
import type { useMessageOutbox } from '../../../features/groups/chat/useMessageOutbox'
import { NewGroupWelcome } from '../components/NewGroupWelcome'
import { useLocateMessage } from '../../../features/threads/useLocateMessage'
import { ThreadPreview } from '../../../features/threads/components/ChatThreads'
import { MessageRow } from './MessageRow'
import { MessageMenuSheet } from './MessageMenuSheet'

interface Props {
  context: ChatContext
  chat: UseGroupMessagesResult
  members: GroupMemberDoc[]
  outbox: ReturnType<typeof useMessageOutbox>
  blocked: ReadonlySet<string>
}

export function MessageList({ context, chat, members, outbox, blocked }: Props) {
  const [menu, setMenu] = useState<string | null>(null)
  const { messages, failed, send, discard, cooldown } = outbox
  const { viewport, onScroll, older, jump, unread } = useChatScroll(messages, chat)
  useLocateMessage(viewport, chat)
  const senders = new Map(members.map((m) => [m.uid, m]))
  const selected = messages.find((m) => m.id === menu && !m.deletedAt)
  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={viewport}
        onScroll={onScroll}
        className="h-full overflow-y-auto overscroll-contain px-4 py-3 [overflow-anchor:none]"
        tabIndex={0}
        aria-label="Riwayat pesan"
        role="region"
      >
        {chat.hasMore && (
          <Button size="sm" fullWidth variant="ghost" loading={chat.loadingMore} onClick={older}>
            Muat pesan sebelumnya
          </Button>
        )}
        {!messages.length && <NewGroupWelcome groupId={context.group.id} />}
        <ol className="m-0 list-none p-0">
          {groupRows(messages).map(({ message: m, start, separator }) => (
            <li key={m.id}>
              {separator && (
                <p className="mx-auto my-4 w-fit rounded-pill bg-chip px-3 py-1 text-center text-caption font-medium text-muted">
                  {separator}
                </p>
              )}
              <div data-message={m.id}>
                <ThreadPreview message={m}>
                  <MessageRow
                    context={context}
                    message={m}
                    sender={senders.get(m.senderId)}
                    start={start}
                    blocked={blocked.has(m.senderId)}
                    failed={failed.has(m.id)}
                    cooldown={cooldown}
                    openMenu={() => setMenu(m.id)}
                    discard={() => discard(m.id)}
                    retry={() => {
                      if (m.type === 'text') send(m.text, m.id)
                    }}
                  />
                </ThreadPreview>
              </div>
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
          Pesan baru
        </Button>
      )}
      {selected && (
        <MessageMenuSheet
          key={selected.id}
          context={context}
          message={selected}
          sender={senders.get(selected.senderId)}
          close={() => setMenu(null)}
        />
      )}
    </div>
  )
}
