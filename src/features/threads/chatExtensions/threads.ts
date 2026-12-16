import { registerChatSlot } from '../../groups/chat/chatSlots'
import { ThreadHeader, ThreadAction, ThreadFooter } from '../components/ChatThreads'

registerChatSlot('headerThreads', ThreadHeader)
registerChatSlot('messageActions', ThreadAction)
registerChatSlot('messageFooter', ThreadFooter)
