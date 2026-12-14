// Fondasi data grup (Batch 2). Halaman dan batch lain mengimpor dari sini saja.

// Hook realtime
export { useGroup, type UseGroupResult } from './useGroup'
export { useGroupMembers, type UseGroupMembersResult } from './useGroupMembers'
export { useMyMembership, type UseMyMembershipResult } from './useMyMembership'
export { useMyGroups, type MyGroup, type UseMyGroupsResult } from './useMyGroups'
export {
  useGroupMessages,
  MESSAGE_PAGE_SIZE,
  type UseGroupMessagesResult,
} from './useGroupMessages'

// Aksi
export { useGroupActions, type GroupActions } from './useGroupActions'
export { GroupError, groupErrorMessage, isGroupError } from './errors'

// Aturan murni
export * from './groupRules'

// Tipe
export type {
  AssignableRole,
  GroupDoc,
  GroupErrorCode,
  GroupJoinRequestDoc,
  GroupMemberDoc,
  GroupPage,
  GroupSettingsUpdate,
  ListGroupsOptions,
  Membership,
  MessageDoc,
  NewGroup,
} from './types'

export { isMockGroupData } from './service'
