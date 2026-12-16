import { useState } from 'react'
import { Avatar, Button, Skeleton } from '../../../components/ui'
import { formatRelatif } from '../../../lib/date'
import { cn } from '../../../lib/cn'
import { moderationErrorMessage } from '../moderationErrors'
import { useBlockActions, useBlockedUsers } from '../useBlockedUsers'

export interface BlockedUsersListProps {
  className?: string
}

/**
 * Daftar orang yang diblokir user aktif, dengan tombol "Buka blokir".
 * Untuk dipasang A di halaman Pengaturan (mis. di dalam Sheet "Orang yang diblok").
 */
export function BlockedUsersList({ className }: BlockedUsersListProps) {
  const { blocks, loading, error } = useBlockedUsers()
  const { unblockUser } = useBlockActions()
  const [busy, setBusy] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const [failure, setFailure] = useState('')

  async function unblock(uid: string, name: string) {
    if (busy) return
    setBusy(uid)
    setFailure('')
    try {
      await unblockUser(uid)
      setStatus(`Blokir ${name} dibuka.`)
    } catch (e) {
      setFailure(moderationErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {loading ? (
        <div role="status" aria-label="Memuat daftar blokir" className="flex flex-col gap-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : error ? (
        <p role="alert" className="m-0 text-small text-err">
          Daftar blokir belum bisa dimuat. Coba lagi nanti.
        </p>
      ) : blocks.length === 0 ? (
        <p className="m-0 text-body text-muted">Kamu belum memblok siapa pun.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {blocks.map((b) => {
            const name = b.blockedDisplayName ?? 'Pengguna GlooMeet'
            return (
              <li key={b.id} className="flex min-h-14 items-center gap-3">
                <span aria-hidden>
                  <Avatar name={name} src={b.blockedPhotoURL} size="md" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body font-medium">{name}</span>
                  <span className="text-caption text-muted">
                    Diblok {formatRelatif(b.createdAt)}
                  </span>
                </span>
                <Button
                  variant="link"
                  size="sm"
                  loading={busy === b.blockedUid}
                  disabled={!!busy}
                  aria-label={`Buka blokir ${name}`}
                  onClick={() => unblock(b.blockedUid, name)}
                >
                  Buka blokir
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="m-0 text-caption text-muted">
        Orang yang kamu blok tidak diberi tahu, tidak bisa mengirim permintaan chat, dan pesannya di
        grup disembunyikan untukmu.
      </p>
      <p role="status" className="m-0 text-small text-ink empty:hidden">
        {status}
      </p>
      {failure && (
        <p role="alert" className="m-0 text-small text-err">
          {failure}
        </p>
      )}
    </div>
  )
}
