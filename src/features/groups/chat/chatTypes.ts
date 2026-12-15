import type { GroupDoc, GroupMemberDoc, MessageDoc } from '../types'
export interface ChatContext {
  group: GroupDoc
  member: GroupMemberDoc
}
export interface ChatSlots {
  headerThreads: ChatContext
  headerSession: ChatContext
  composerAI: ChatContext & { insertText: (text: string) => void }
  composerAttachment: ChatContext
  messageActions: ChatContext & { message: MessageDoc; close: () => void }
  messageFooter: ChatContext & { message: MessageDoc }
}
