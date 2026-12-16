import { useMemo } from 'react'
import { canDirectMessage } from '../../lib/accountRules'
import type { GroupMember } from '../../types'
import { groupsService, isMockGroupData } from '../groups/service'
import type { MyGroup } from '../groups/useMyGroups'
import type { Subscribe } from '../groups/useWatch'
import { useGroupRows } from '../messaging/useMessaging'
import { useBlockedUsers } from '../moderation'
import { mockBlocked } from './mockData'

type Contact = { person: GroupMember; group: MyGroup['group'] }
function listen({ group, member }: MyGroup): Subscribe<Contact[]> {
  return (next, error) =>
    groupsService.watchMembers(
      group.id,
      (members) =>
        next(
          members
            .filter(
              (m) =>
                m.uid !== member.uid &&
                canDirectMessage(member, m) &&
                !(isMockGroupData && mockBlocked(member.uid, m.uid)),
            )
            .map((person) => ({ person, group })),
        ),
      error,
    )
}

/** Direktori hanya memakai keanggotaan grup yang bisa dibaca oleh pengguna. */
export function useRequestContacts() {
  const rows = useGroupRows(listen)
  const blocks = useBlockedUsers()
  const contacts = useMemo(() => {
    const result = new Map<string, Contact>()
    if (!blocks.error && !blocks.loading)
      for (const row of rows.data) {
        if (!result.has(row.person.uid) && !blocks.blockedUids.has(row.person.uid))
          result.set(row.person.uid, row)
      }
    return result
  }, [rows.data, blocks.error, blocks.loading, blocks.blockedUids])
  return { contacts, error: rows.error ?? blocks.error, loading: rows.loading || blocks.loading }
}
