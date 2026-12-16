import { Send } from 'lucide-react'
import { Button } from '../../components/ui'
import type { ChatSlots } from '../groups/chat/chatTypes'
import { ThreadAction } from '../threads/components/ChatThreads'
import { requestPath } from './requestPresentation'

/** Slot tunggal Batch 2 menampung aksi utas dan permintaan sekaligus. */
export function RequestAction(props: ChatSlots['messageActions']) {
  const { message, member, group, close } = props
  return (
    <>
      <ThreadAction {...props} />
      {message.type === 'text' &&
        !message.deletedAt &&
        !message.pending &&
        message.senderId !== member.uid && (
          <Button
            variant="ghost"
            leftIcon={<Send aria-hidden />}
            to={requestPath(message.senderId, group.id)}
            onClick={close}
          >
            Kirim permintaan chat
          </Button>
        )}
    </>
  )
}
