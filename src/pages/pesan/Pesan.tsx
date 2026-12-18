import { useSearchParams } from 'react-router-dom'
import { ChevronRight, Mail } from 'lucide-react'
import { PageHeader, ThemeToggle } from '../../components/layout'
import { Avatar, Card } from '../../components/ui'
import { useMyGroups } from '../../features/groups'
import { useIncomingChatRequests, useMyChats } from '../../features/directMessages'
import { useMessagingUid } from '../../features/messaging/useMessaging'
import { inboxPath } from '../../features/directMessages/requestPresentation'
import { cn } from '../../lib/cn'
import { isMockAuth } from '../../features/auth'
import Permintaan from './Permintaan'

export default function Pesan() {
  const [params] = useSearchParams()
  return params.get('tab') === 'permintaan' ? <Permintaan /> : <Conversations />
}

function Conversations() {
  const uid = useMessagingUid()
  const incoming = useIncomingChatRequests()
  const groups = useMyGroups()
  const privateChats = useMyChats()
  return (
    <>
      <PageHeader
        variant="root"
        title="Pesan"
        className={cn(isMockAuth && 'pt-8')}
        actions={<ThemeToggle className="md:hidden" />}
      />
      <div className="grid gap-3 px-4 pt-3">
        <Card className="flex items-center gap-3 rounded-tile" to={inboxPath}>
          <Mail aria-hidden className="size-5" />
          <span className="flex-1 font-medium">Permintaan chat</span>
          {!!incoming.requests.length && (
            <span className="num rounded-pill bg-acc px-2 text-label text-acc-ink">
              {incoming.requests.length}
            </span>
          )}
          <ChevronRight aria-hidden className="size-4" />
        </Card>
        <h2 className="mt-2 mb-0 text-label font-semibold">Grup</h2>
        {groups.groups.map(({ group }) => (
          <Card
            key={group.id}
            className="flex items-center gap-3 rounded-tile"
            padding="sm"
            to={'/grup/' + encodeURIComponent(group.id) + '/chat'}
          >
            <Avatar name={group.name} shape="rounded" />
            {group.name}
          </Card>
        ))}
        <h2 className="mt-2 mb-0 text-label font-semibold">Pribadi</h2>
        {privateChats.chats.map((chat) => {
          const id = chat.participantIds.find((p) => p !== uid)
          const person = id && chat.participantInfo[id]
          return person ? (
            <Card
              key={chat.id}
              className="flex items-center gap-3 rounded-tile"
              padding="sm"
              to={'/pesan/' + encodeURIComponent(chat.id)}
            >
              <Avatar name={person.displayName} src={person.photoURL} />
              {person.displayName}
            </Card>
          ) : null
        })}
        {(groups.error || privateChats.error) && (
          <p role="alert">Sebagian percakapan belum bisa dimuat.</p>
        )}
      </div>
    </>
  )
}
