import type { Message } from '../../types'
import { mockBlocked } from '../directMessages/mockData'
import { groupsService, isMockGroupData } from '../groups/service'
import type { MyGroup } from '../groups/useMyGroups'
import type { Subscribe } from '../groups/useWatch'
import { useMyChats, useIncomingChatRequests } from '../directMessages'
import { useBlockedUsers } from '../moderation/useBlockedUsers'
import { useReadMarkers } from '../readState'
import { useGroupRows, useMessagingUid } from '../messaging/useMessaging'
import { isUnread } from '../messaging/messagingRules'

function recent({ group, member }: MyGroup): Subscribe<{ id: string; messages: Message[] }[]> {
  return (next, error) =>
    groupsService.watchMessages(
      group.id,
      { mode: member.accountMode },
      (messages) => next([{ id: group.id, messages }]),
      error,
    )
}
/** Jumlah percakapan belum dibaca dan permintaan masuk yang masih pending. */
export function useInboxUnread() {
  const uid = useMessagingUid()
  const { markers, loading } = useReadMarkers()
  const { chats } = useMyChats()
  const { requests } = useIncomingChatRequests()
  const { data } = useGroupRows(recent)
  const blocks = useBlockedUsers()
  if (!uid || loading || blocks.loading || blocks.error) return { groups: 0, chats: 0, requests: 0 }
  return {
    groups: data.filter(({ id, messages }) => {
      const last = messages.findLast((m) => !m.deletedAt && !blocks.isBlocked(m.senderId))
      return last && isUnread(last.createdAt, last.senderId, markers.get(`group:${id}`), uid)
    }).length,
    chats: chats.filter(
      (c) =>
        !blocks.isBlocked(c.lastSenderId) &&
        !(isMockGroupData && c.lastSenderId && mockBlocked(uid, c.lastSenderId)) &&
        isUnread(c.lastMessageAt, c.lastSenderId, markers.get(`chat:${c.id}`), uid),
    ).length,
    requests: requests.length,
  }
}
