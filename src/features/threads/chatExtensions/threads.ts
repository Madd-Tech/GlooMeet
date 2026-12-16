import { RequestAction } from '../../directMessages/RequestAction'
import { registerChatSlot } from '../../groups/chat/chatSlots'
import { ThreadHeader, ThreadFooter } from '../components/ChatThreads'

registerChatSlot('headerThreads', ThreadHeader)
registerChatSlot('messageActions', RequestAction)
registerChatSlot('messageFooter', ThreadFooter)
