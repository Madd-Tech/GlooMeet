import { useState } from 'react'
import { Button, Checkbox, Sheet } from '../../../components/ui'
import {
  memberOptions,
  groupErrorMessage,
  useGroupActions,
  type GroupMemberDoc,
} from '../../../features/groups'
import type { GroupRole } from '../../../types'

type Action = 'promote' | 'demote' | 'remove' | 'transfer' | 'accept' | 'reject' | 'unban'
const labels: Record<Action, string> = {
  promote: 'Jadikan admin',
  demote: 'Cabut admin',
  remove: 'Keluarkan dari grup',
  transfer: 'Serahkan kepemilikan',
  accept: 'Terima',
  reject: 'Tolak',
  unban: 'Cabut larangan',
}
const explanations: Record<Action, string> = {
  promote: 'Anggota ini akan bisa mengubah pengaturan dan mengelola anggota biasa.',
  demote: 'Akses pengaturan akan dicabut. Orang ini tetap menjadi anggota grup.',
  remove: 'Orang ini akan kehilangan akses ke chat dan catatan grup.',
  transfer:
    'Orang ini akan menjadi pemilik grup. Kamu akan menjadi admin dan tidak bisa mengambil kembali kepemilikan sendiri.',
  accept: 'Pemohon akan bisa membaca chat dan catatan grup.',
  reject: 'Pemohon harus mengirim permintaan baru jika ingin bergabung.',
  unban: 'Orang ini bisa mengikuti proses bergabung lagi. Keanggotaan lama tidak dipulihkan.',
}
const confirmations: Record<Action, string> = {
  promote: 'menjadikan',
  demote: 'mencabut peran admin dari',
  remove: 'mengeluarkan',
  transfer: 'menyerahkan kepemilikan kepada',
  accept: 'menerima permintaan',
  reject: 'menolak permintaan',
  unban: 'mencabut larangan untuk',
}
export type Selection =
  | { kind: 'manage'; person: GroupMemberDoc }
  | { kind: 'accept' | 'reject' | 'unban'; person: { uid: string; displayName: string } }
interface Props {
  id: string
  role: GroupRole
  selection: Selection
  full: boolean
  close: (message?: string) => void
}
export function MemberActionSheet({ id, role, selection, full, close }: Props) {
  const actions = useGroupActions()
  const [choice, setChoice] = useState<Action | null>(
    selection.kind === 'manage' ? null : selection.kind,
  )
  const [ban, setBan] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { uid, displayName } = selection.person
  const options = selection.kind === 'manage' ? memberOptions(role, selection.person.role) : []
  const blocked = choice === 'accept' && full
  const run: Record<Action, () => Promise<void>> = {
    promote: () => actions.setMemberRole(id, uid, 'admin'),
    demote: () => actions.setMemberRole(id, uid, 'member'),
    remove: () => actions.removeMember(id, uid, { ban }),
    transfer: () => actions.transferOwnership(id, uid),
    accept: () => actions.acceptJoinRequest(id, uid),
    reject: () => actions.rejectJoinRequest(id, uid),
    unban: () => actions.revokeBan(id, uid),
  }
  async function submit() {
    if (busy || !choice || blocked) return
    setBusy(true)
    setError('')
    try {
      await run[choice]()
      const messages: Record<Action, string> = {
        promote: displayName + ' sekarang admin.',
        demote: displayName + ' sekarang anggota biasa.',
        remove:
          displayName +
          (ban ? ' dikeluarkan dan dilarang bergabung lagi.' : ' dikeluarkan dari grup.'),
        transfer: displayName + ' sekarang pemilik grup. Kamu menjadi admin.',
        accept: displayName + ' telah bergabung.',
        reject: 'Permintaan ' + displayName + ' ditolak.',
        unban: 'Larangan untuk ' + displayName + ' dicabut.',
      }
      close(messages[choice])
    } catch (e) {
      setError(groupErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet
      open
      title={choice ? labels[choice] : 'Kelola anggota'}
      onClose={() => {
        if (!busy) close()
      }}
    >
      <div className="flex flex-col gap-3 wrap-anywhere">
        {choice ? (
          <>
            <p className="m-0 text-body">
              Kamu yakin ingin {confirmations[choice]} <strong>{displayName}</strong>
              {choice === 'promote' ? ' sebagai admin' : ''}?
            </p>
            <p className="m-0 text-small text-muted">{explanations[choice]}</p>
            {choice === 'remove' && (
              <Checkbox
                label="Larang bergabung lagi"
                checked={ban}
                disabled={busy}
                onChange={(e) => setBan(e.target.checked)}
              />
            )}
            {blocked && (
              <p role="status">Grup penuh. Tambah kapasitas sebelum menerima permintaan ini.</p>
            )}
            {error && (
              <p role="alert" className="text-small text-err">
                {error}
              </p>
            )}
            <Button
              variant={choice === 'remove' || choice === 'reject' ? 'danger' : 'primary'}
              loading={busy}
              disabled={blocked}
              onClick={submit}
            >
              {labels[choice]}
            </Button>
          </>
        ) : (
          <>
            <strong>{displayName}</strong>
            {options.map((key) => (
              <Button
                key={key}
                variant={key === 'remove' ? 'danger' : 'secondary'}
                onClick={() => setChoice(key)}
              >
                {labels[key]}
              </Button>
            ))}
          </>
        )}
        <Button variant="ghost" disabled={busy} onClick={() => close()}>
          Batal
        </Button>
      </div>
    </Sheet>
  )
}
