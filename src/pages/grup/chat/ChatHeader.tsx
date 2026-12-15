import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../../../components/layout'
import { isMockAuth } from '../../../features/auth'
import { cn } from '../../../lib/cn'
import { Button, IconButton, Sheet } from '../../../components/ui'
import { canManageMembers, useGroupActions } from '../../../features/groups'
import type { ChatContext } from '../../../features/groups/chat/chatTypes'
import { chatSlot } from '../../../features/groups/chat/chatSlots'
import { LeaveGroupSheet } from '../components/GroupMenuSheets'

export function ChatHeader({ context }: { context: ChatContext }) {
  const { group, member } = context
  const detail = '/grup/' + group.id
  const [menu, setMenu] = useState<'menu' | 'leave' | null>(null)
  const { leaveGroup } = useGroupActions()
  const navigate = useNavigate()
  const close = () => setMenu(null)
  return (
    <>
      <PageHeader
        className={cn('shrink-0 border-b border-line bg-surface', isMockAuth && 'pt-8')}
        back
        backFallback={detail}
        title={
          <Link className="flex min-h-11 flex-col justify-center text-ink no-underline" to={detail}>
            <span className="truncate">{group.name}</span>
            <span className="num text-label font-normal text-muted">
              {group.memberCount} anggota
            </span>
          </Link>
        }
        actions={
          <>
            {chatSlot('headerSession', context)}
            {chatSlot('headerThreads', context)}
            <IconButton
              label="Menu grup"
              icon={<Ellipsis aria-hidden />}
              onClick={() => setMenu('menu')}
            />
          </>
        }
      />
      <Sheet title="Menu grup" open={menu === 'menu'} onClose={close}>
        <div className="flex flex-col gap-1">
          <Button variant="ghost" to={detail}>
            Detail grup
          </Button>
          {canManageMembers(member.role) && (
            <Button variant="ghost" to={detail + '/pengaturan'}>
              Pengaturan grup
            </Button>
          )}
          <Button variant="danger" onClick={() => setMenu('leave')}>
            Keluar grup
          </Button>
        </div>
      </Sheet>
      <LeaveGroupSheet
        open={menu === 'leave'}
        onClose={close}
        groupId={group.id}
        groupName={group.name}
        isOwner={member.role === 'owner'}
        onLeave={async () => {
          await leaveGroup(group.id)
          await navigate(detail, { replace: true })
        }}
      />
    </>
  )
}
