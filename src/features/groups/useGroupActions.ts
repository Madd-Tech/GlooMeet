import { useMemo } from 'react'
import type { GroupTargetLevel } from '../../types'
import { useAuth } from '../auth'
import { GroupError } from './groupErrors'
import { groupViewer, type GroupViewer } from './groupRules'
import { groupsService } from './service'
import type {
  AssignableRole,
  GroupActor,
  GroupDoc,
  GroupPage,
  GroupSettingsUpdate,
  ListGroupsOptions,
  NewGroup,
  SendContext,
} from './types'

export interface GroupActions {
  /** Viewer user aktif, untuk `canSeeGroup`/`canJoinGroup` di halaman. */
  viewer: GroupViewer
  listGroups(options?: ListGroupsOptions): Promise<GroupPage>
  /** Rekomendasi dari minat di profil user aktif. */
  listRecommendedGroups(): Promise<GroupDoc[]>
  /** Grup aktif dengan topik dan jenjang yang sama, maks. 3. */
  findSimilarGroups(topic: string, level: GroupTargetLevel): Promise<GroupDoc[]>
  getGroup(groupId: string): Promise<GroupDoc | null>
  createGroup(data: NewGroup): Promise<string>
  joinPublicGroup(groupId: string): Promise<void>
  requestToJoin(groupId: string, message?: string): Promise<void>
  cancelJoinRequest(groupId: string): Promise<void>
  acceptJoinRequest(groupId: string, uid: string): Promise<void>
  rejectJoinRequest(groupId: string, uid: string): Promise<void>
  leaveGroup(groupId: string): Promise<void>
  removeMember(groupId: string, uid: string, options?: { ban?: boolean }): Promise<void>
  setMemberRole(groupId: string, uid: string, role: AssignableRole): Promise<void>
  transferOwnership(groupId: string, uid: string): Promise<void>
  revokeBan(groupId: string, uid: string): Promise<void>
  updateGroupSettings(groupId: string, partial: GroupSettingsUpdate, note?: string): Promise<void>
  sendMessage(groupId: string, text: string, context?: SendContext): Promise<string>
  deleteMessage(groupId: string, messageId: string): Promise<void>
  setPinned(groupId: string, messageId: string, pinned: boolean): Promise<void>
}

/**
 * Semua aksi dan bacaan sekali untuk grup, sudah terikat ke user aktif dari `useAuth()`.
 *
 * ```tsx
 * const { joinPublicGroup } = useGroupActions()
 * try {
 *   await joinPublicGroup(grupId)
 * } catch (error) {
 *   setPesan(groupErrorMessage(error)) // "Grup ini sudah penuh.", dst.
 * }
 * ```
 *
 * Aksi tulis melempar `GroupError` dengan kode `limited_mode` bila user belum login,
 * belum verifikasi, atau belum onboarding. Bentuk fungsinya sama di mode Firestore dan dummy.
 */
export function useGroupActions(): GroupActions {
  const { firebaseUser, profile, status } = useAuth()
  const uid = firebaseUser?.uid

  return useMemo(() => {
    const viewer = groupViewer(status, profile)
    const actor = (): GroupActor => {
      if (!uid) throw new GroupError('limited_mode')
      return { uid, profile, viewer }
    }
    const s = groupsService
    return {
      viewer,
      listGroups: (options) => s.listGroups(viewer, options),
      listRecommendedGroups: () => s.listRecommendedGroups(viewer, profile?.interests ?? []),
      findSimilarGroups: (topic, level) => s.findSimilarGroups(viewer, topic, level),
      getGroup: (groupId) => s.getGroup(groupId),
      createGroup: async (data) => s.createGroup(actor(), data),
      joinPublicGroup: async (groupId) => s.joinPublicGroup(actor(), groupId),
      requestToJoin: async (groupId, message) => s.requestToJoin(actor(), groupId, message),
      cancelJoinRequest: async (groupId) => s.cancelJoinRequest(actor(), groupId),
      acceptJoinRequest: async (groupId, target) => s.acceptJoinRequest(actor(), groupId, target),
      rejectJoinRequest: async (groupId, target) => s.rejectJoinRequest(actor(), groupId, target),
      leaveGroup: async (groupId) => s.leaveGroup(actor(), groupId),
      removeMember: async (groupId, target, options) =>
        s.removeMember(actor(), groupId, target, options),
      setMemberRole: async (groupId, target, role) =>
        s.setMemberRole(actor(), groupId, target, role),
      transferOwnership: async (groupId, target) => s.transferOwnership(actor(), groupId, target),
      revokeBan: async (groupId, target) => s.revokeBan(actor(), groupId, target),
      updateGroupSettings: async (groupId, partial, note) =>
        s.updateGroupSettings(actor(), groupId, partial, note),
      sendMessage: async (groupId, text, context) => s.sendMessage(actor(), groupId, text, context),
      deleteMessage: async (groupId, messageId) => s.deleteMessage(actor(), groupId, messageId),
      setPinned: async (groupId, messageId, pinned) =>
        s.setPinned(actor(), groupId, messageId, pinned),
    } satisfies GroupActions
  }, [uid, profile, status])
}
