import { useCallback } from 'react'
import type { Group } from '../../types'
import { extraMember } from './mockData'
import { groupsService, isMockGroupData } from '../groups/service'
import type { MyGroup } from '../groups/useMyGroups'
import type { Subscribe } from '../groups/useWatch'
import { useGroupRows } from '../messaging/useMessaging'

/** Irisan grup melalui dokumen anggota target di grup yang saya ikuti. */
export function useSharedGroups(otherUid?: string) {
  const listen = useCallback(
    ({ group }: MyGroup): Subscribe<Group[]> =>
      (next, error) =>
        groupsService.watchMember(
          group.id,
          otherUid!,
          (m) => next(m || (isMockGroupData && extraMember(group.id, otherUid!)) ? [group] : []),
          error,
        ),
    [otherUid],
  )
  const { data, loading, error } = useGroupRows(listen, !!otherUid)
  return { groups: data, loading, error }
}
