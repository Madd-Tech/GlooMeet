import { useCallback } from 'react'
import { useAuth } from '../auth'
import { groupsService } from './service'
import type { GroupDoc, GroupMemberDoc, Membership, Unsubscribe } from './types'
import { useWatch, type Subscribe } from './useWatch'

/** Satu grup yang saya ikuti, beserta dokumen keanggotaan saya di sana. */
export interface MyGroup {
  group: GroupDoc
  member: GroupMemberDoc
}

const EMPTY: MyGroup[] = []

export interface UseMyGroupsResult {
  /** Urut dari `lastActivityAt` terbaru. */
  groups: MyGroup[]
  loading: boolean
  error: Error | null
}

/**
 * Grup yang diikuti user aktif, realtime, urut dari aktivitas terbaru. Dipakai tab
 * Pesan (daftar chat grup) dan pemilih grup di Buat Sesi.
 *
 * ```tsx
 * const { groups, loading } = useMyGroups()
 * groups.map(({ group, member }) => <ChatRow key={group.id} group={group} role={member.role} />)
 * ```
 *
 * Bergabung, keluar, atau pesan baru (mengubah `lastActivityAt`) langsung terlihat.
 * Di Firestore memakai query collection group `members` (perlu index `uid` ASC).
 */
export function useMyGroups(): UseMyGroupsResult {
  const uid = useAuth().firebaseUser?.uid
  const subscribe = useCallback<Subscribe<MyGroup[]>>(
    (next, onError) => {
      const groupWatchers = new Map<string, Unsubscribe>()
      const groups = new Map<string, GroupDoc | null>()
      let memberships: Membership[] | null = null

      const emit = () => {
        if (!memberships || memberships.some((m) => !groups.has(m.groupId))) return
        next(
          memberships
            .flatMap(({ groupId, member }): MyGroup[] => {
              const group = groups.get(groupId)
              return group ? [{ group, member }] : []
            })
            .sort((a, b) => b.group.lastActivityAt.toMillis() - a.group.lastActivityAt.toMillis()),
        )
      }

      const stopMemberships = groupsService.watchMyMemberships(
        uid ?? '',
        (list) => {
          memberships = list
          const ids = new Set(list.map((m) => m.groupId))
          for (const [id, stop] of groupWatchers) {
            if (!ids.has(id)) {
              stop()
              groupWatchers.delete(id)
              groups.delete(id)
            }
          }
          for (const id of ids) {
            if (groupWatchers.has(id)) continue
            groupWatchers.set(
              id,
              groupsService.watchGroup(
                id,
                (group) => {
                  groups.set(id, group)
                  emit()
                },
                onError,
              ),
            )
          }
          emit()
        },
        onError,
      )

      return () => {
        stopMemberships()
        for (const stop of groupWatchers.values()) stop()
      }
    },
    [uid],
  )
  const { data, loading, error } = useWatch(uid ? subscribe : null, EMPTY)
  return { groups: data, loading, error }
}
