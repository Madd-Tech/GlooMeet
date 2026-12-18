import { useState } from 'react'
import { Info } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { PageHeader, ThemeToggle } from '../../components/layout'
import { Button } from '../../components/ui'
import { isMockAuth, useAuth } from '../../features/auth'
import { useGroup, useGroupMembers, useMyMembership } from '../../features/groups'
import { useMySanction, useBlockedUsers, SanctionBanner } from '../../features/moderation'
import { threadTitleFromText } from '../../features/messaging/messagingRules'
import { useThread } from '../../features/threads/useThread'
import { useThreadOrigins } from '../../features/threads/useThreadOrigins'
import { ThreadHistory } from '../../features/threads/components/ThreadHistory'
import { ThreadMenu } from '../../features/threads/components/ThreadMenu'
import { ReplyComposer } from '../../features/threads/components/ReplyComposer'
import { cn } from '../../lib/cn'
import { ChatLoading } from './chat/ChatStates'

export default function UtasGrup() {
  const { grupId = '', utasId = '' } = useParams()
  const { profile } = useAuth()
  const [attempt, retry] = useState(0)
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-(--content-mid) flex-1 flex-col md:border-x md:border-line">
      <Room
        key={[grupId, utasId, profile?.uid, attempt].join(':')}
        groupId={grupId}
        id={utasId}
        retry={() => retry((n) => n + 1)}
      />
    </div>
  )
}

function Room({ groupId, id, retry }: { groupId: string; id: string; retry: () => void }) {
  const group = useGroup(groupId)
  const membership = useMyMembership(groupId)
  const { member } = membership
  const members = useGroupMembers(member ? groupId : undefined)
  const access = useMySanction()
  const blocks = useBlockedUsers()
  const result = useThread(groupId, id)
  const { thread } = result
  const origins = useThreadOrigins(
    member && !result.loading ? { uid: member.uid, mode: member.accountMode } : undefined,
    groupId,
    id,
    thread?.contextMessageId,
  )
  const { root, question } = origins
  const back = '/grup/' + groupId + '/chat'
  const error = group.error ?? membership.error ?? result.error ?? origins.error ?? blocks.error
  const loading =
    group.loading || membership.loading || result.loading || origins.loading || blocks.loading
  if (loading && !error) return <ChatLoading />
  if (
    error ||
    !group.group ||
    !member ||
    !root ||
    root.deletedAt ||
    (root.type !== 'text' && root.type !== 'glooai') ||
    blocks.isBlocked(root.senderId) ||
    blocks.isBlocked(thread?.createdBy) ||
    blocks.isBlocked(question?.senderId)
  )
    return (
      <>
        <PageHeader back={back} title="Utas grup" />
        <div className="m-auto flex flex-col items-center gap-3 px-4 text-center">
          <p role="status">
            {error ? 'Utas belum bisa dimuat. Periksa koneksimu.' : 'Utas tidak tersedia.'}
          </p>
          {error && <Button onClick={retry}>Coba lagi</Button>}
          <Button to={back} variant="secondary">
            Kembali ke chat grup
          </Button>
        </div>
      </>
    )
  const context = { group: group.group, member }
  const active = thread?.status !== 'resolved'
  const canWrite = !access.error && !access.loading && access.limits.write
  return (
    <>
      <PageHeader
        className={cn('shrink-0 border-b border-line bg-surface', isMockAuth && 'pt-8')}
        back
        backFallback={back}
        title={thread?.title ?? threadTitleFromText(root.text)}
        subtitle={`Utas · ${group.group.name} · ${thread?.replyCount ?? 0} balasan`}
        actions={
          <>
            {thread && (
              <ThreadMenu context={context} thread={thread} root={root} canWrite={canWrite} />
            )}
            <ThemeToggle className="md:hidden" />
          </>
        }
      />
      {root.type === 'glooai' && (
        <div className="flex shrink-0 items-start gap-2 px-4 py-2 text-caption text-muted">
          <Info aria-hidden className="size-4 shrink-0" />
          <p className="m-0">
            <strong className="font-medium text-ink">
              GlooAI hanya membaca utas ini, bukan seluruh chat grup.
            </strong>{' '}
            Utas tidak dihitung ke dashboard aktivitas dan afinitas.
          </p>
        </div>
      )}
      <ThreadHistory
        context={context}
        thread={thread}
        root={root}
        question={question}
        members={members.members}
        blocked={blocks.blockedUids}
        canWrite={canWrite}
      />
      {!active ? (
        <p
          role="status"
          className="m-0 border-t border-line bg-surface px-4 py-4 text-center text-small text-muted"
        >
          Utas selesai. Kamu masih bisa membaca semua balasan.
        </p>
      ) : access.error ? (
        <Button onClick={retry}>Coba lagi memuat izin kirim</Button>
      ) : access.loading ? (
        <p role="status" className="px-4 text-small text-muted">
          Memeriksa izin kirim…
        </p>
      ) : access.limits.sendMessage ? (
        <ReplyComposer groupId={groupId} id={id} existing={!!thread} />
      ) : (
        <SanctionBanner className="mx-4 mb-3" />
      )}
    </>
  )
}
