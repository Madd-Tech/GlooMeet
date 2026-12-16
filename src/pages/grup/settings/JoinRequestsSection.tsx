import { Check, X } from 'lucide-react'
import { Avatar, IconButton } from '../../../components/ui'
import type { GroupJoinRequestDoc } from '../../../features/groups'
import { formatRelatif } from '../../../lib/date'
import type { Selection } from './MemberActionSheet'

interface Props {
  requests: GroupJoinRequestDoc[]
  full: boolean
  select: (s: Selection) => void
}
export function JoinRequestsSection({ requests, full, select }: Props) {
  return (
    <div className="flex flex-col gap-3 border-b border-line pb-3">
      <h3 className="m-0 text-body font-semibold">Permintaan bergabung ({requests.length})</h3>
      {!requests.length ? (
        <p className="m-0 text-small text-muted">Belum ada permintaan.</p>
      ) : (
        full && (
          <p className="m-0 text-small text-muted">
            Grup penuh. Tambah kapasitas sebelum menerima permintaan.
          </p>
        )
      )}
      {requests.map((person) => (
        <div key={person.uid} className="flex items-center gap-2">
          <Avatar name={person.displayName} src={person.photoURL} size="sm" />
          <div className="min-w-0 flex-1 wrap-anywhere">
            <strong className="text-small">{person.displayName}</strong>
            <p className="m-0 text-small">{person.message || 'Tanpa pesan'}</p>
            <span className="text-caption text-muted">{formatRelatif(person.createdAt)}</span>
          </div>
          <IconButton
            label={'Terima ' + person.displayName}
            icon={<Check aria-hidden />}
            className="bg-pill text-pill-ink hover:bg-pill disabled:bg-track"
            disabled={full}
            onClick={() => select({ kind: 'accept', person })}
          />
          <IconButton
            label={'Tolak ' + person.displayName}
            icon={<X aria-hidden />}
            className="bg-bg"
            onClick={() => select({ kind: 'reject', person })}
          />
        </div>
      ))}
    </div>
  )
}
