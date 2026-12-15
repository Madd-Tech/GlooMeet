import { Avatar, Button } from '../../../components/ui'
import type { GroupBan } from '../../../types'
import { SettingsSection } from './SettingsSection'
import type { Selection } from './MemberActionSheet'

export function BannedMembersSection({
  bans,
  select,
}: {
  bans: GroupBan[]
  select: (s: Selection) => void
}) {
  return (
    <SettingsSection title="Dilarang bergabung">
      {!bans.length && (
        <p className="m-0 text-small text-muted">Belum ada akun yang dilarang bergabung.</p>
      )}
      {bans.map((ban) => {
        const name = ban.displayName || 'Akun ' + ban.uid
        return (
          <div key={ban.uid} className="flex flex-wrap items-center gap-2">
            <Avatar name={name} src={ban.photoURL} size="sm" />
            <strong className="min-w-20 flex-1 text-small wrap-anywhere">{name}</strong>
            <Button
              size="sm"
              variant="secondary"
              aria-label={'Cabut larangan ' + name}
              onClick={() => select({ kind: 'unban', person: { uid: ban.uid, displayName: name } })}
            >
              Cabut larangan
            </Button>
          </div>
        )
      })}
    </SettingsSection>
  )
}
