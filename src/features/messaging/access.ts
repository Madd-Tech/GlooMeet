import { auth } from '../../lib/firebase'
import { getMockUser, isMockAuth } from '../auth/mockUsers'
import { groupsService, isMockGroupData } from '../groups/service'
import type { Membership, GroupMemberDoc } from '../groups/types'
import type { Subscribe } from '../groups/useWatch'
import { getMockModerationStore } from '../moderation/mockStore'
import { moderationService } from '../moderation/service'
import type { BlockDoc } from '../moderation/types'
import { extraMember, mockBlocked } from '../directMessages/mockData'
import { groupDoc, groupMember, sanctionDoc } from '../../lib/firestore/paths'
import type { Unit } from './store'

/** Baca satu snapshot dan lepaskan listener termasuk jika mock mengirim sinkron. */
export function first<T>(source: Subscribe<T>) {
  return new Promise<T>((resolve, reject) => {
    const stop = source(
      (value) => {
        resolve(value)
        queueMicrotask(() => stop())
      },
      (e) => {
        reject(e)
        queueMicrotask(() => stop())
      },
    )
  })
}

/** Daftar kandidat untuk diperiksa ulang di dalam transaksi. */
export async function memberships(uid: string) {
  return first<Membership[]>((next, error) => groupsService.watchMyMemberships(uid, next, error))
}
export async function memberAt(unit: Pick<Unit, 'read'>, group: string, uid: string) {
  return isMockGroupData
    ? (extraMember(group, uid) ??
        first<GroupMemberDoc | null>((next, error) =>
          groupsService.watchMember(group, uid, next, error),
        ))
    : unit.read(groupMember(group, uid))
}
export async function groupAt(unit: Pick<Unit, 'read'>, group: string) {
  return isMockGroupData ? groupsService.getGroup(group) : unit.read(groupDoc(group))
}
export async function restriction(unit: Pick<Unit, 'read'>, uid: string) {
  return isMockGroupData
    ? getMockModerationStore().sanctionOf(uid)
    : ((await unit.read(sanctionDoc(uid))) ?? null)
}
/** Blok balik bersifat privat. Rules 5.7 wajib menolak kedua arah secara atomik. */
export async function blocked(uid: string, other: string) {
  if (isMockGroupData)
    return (
      mockBlocked(uid, other) ||
      getMockModerationStore()
        .read()
        .blocks.some(
          (b) =>
            (b.blockerUid === uid && b.blockedUid === other) ||
            (b.blockerUid === other && b.blockedUid === uid),
        )
    )
  const blocks = await first<BlockDoc[]>((next, error) =>
    moderationService.watchBlocks(uid, next, error),
  )
  return blocks.some((b) => b.blockedUid === other)
}
export function currentIdentity() {
  return isMockAuth ? getMockUser().firebaseUser : auth.currentUser
}
