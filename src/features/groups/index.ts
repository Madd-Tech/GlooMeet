// Fondasi data grup (Batch 2). Halaman dan batch lain mengimpor dari sini saja.

// Hook realtime
export { useGroup, type UseGroupResult } from './useGroup'
export { useGroupSettings } from './useGroupSettings'
export { capacityError, countWords, memberOptions, NOTE_WORD_LIMIT } from './groupSettings'
export { useGroupMembers, type UseGroupMembersResult } from './useGroupMembers'
export { useMyMembership, type UseMyMembershipResult } from './useMyMembership'
export { useMyGroups, type MyGroup, type UseMyGroupsResult } from './useMyGroups'
export {
  useGroupMessages,
  MESSAGE_PAGE_SIZE,
  type UseGroupMessagesResult,
} from './useGroupMessages'

export { useJoinState, type UseJoinStateResult } from './useJoinState'
export { useCreateGroupGate, type UseCreateGroupGateResult } from './useCreateGroupGate'

// Aksi
export { useGroupActions, type GroupActions } from './useGroupActions'
export { GroupError, groupErrorMessage, isGroupError, joinErrorMessage } from './groupErrors'

// Aturan murni
export * from './groupRules'
export * from './joinState'
export * from './exploreGroups'

// Tipe
export type {
  AssignableRole,
  CreateBlockers,
  GroupDoc,
  GroupErrorCode,
  GroupJoinRequestDoc,
  GroupMemberDoc,
  GroupPage,
  GroupSettingsUpdate,
  JoinBlockers,
  ListGroupsOptions,
  Membership,
  MessageDoc,
  NewGroup,
} from './types'

export { isMockGroupData } from './service'
export { NAME_MAX, DESCRIPTION_MAX } from './serviceGuards'
