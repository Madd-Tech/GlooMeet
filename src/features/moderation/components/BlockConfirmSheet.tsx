import { useState } from 'react'
import { Button, Sheet } from '../../../components/ui'
import { moderationErrorMessage } from '../moderationErrors'
import type { BlockTarget } from '../types'
import { useBlockActions } from '../useBlockedUsers'

export interface BlockConfirmSheetProps {
  /** Orang yang akan diblokir; `null` = sheet tertutup. */
  target: (BlockTarget & { displayName: string }) | null
  onClose: () => void
  /** Dipanggil setelah berhasil, mis. untuk menampilkan toast. */
  onBlocked?: (message: string) => void
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name

/** Konfirmasi "Blok {nama}?" sebelum memblokir. */
export function BlockConfirmSheet({ target, onClose, onBlocked }: BlockConfirmSheetProps) {
  const { blockUser } = useBlockActions()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const name = target ? firstName(target.displayName) : ''

  async function confirm() {
    if (!target || busy) return
    setBusy(true)
    setError('')
    try {
      await blockUser(target.uid, { displayName: target.displayName, photoURL: target.photoURL })
      onBlocked?.(`${name} diblok. Pesannya disembunyikan darimu.`)
      onClose()
    } catch (e) {
      setError(moderationErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={!!target}
      onClose={() => {
        if (!busy) {
          setError('')
          onClose()
        }
      }}
      title={`Blok ${name}?`}
      description={`Pesan ${name} akan disembunyikan darimu di semua grup, dan dia tidak bisa mengirim permintaan chat ke kamu. Dia tidak diberi tahu. Kamu bisa membuka blokir di Pengaturan.`}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={busy} onClick={onClose}>
            Batal
          </Button>
          <Button variant="danger" className="flex-[1.3]" loading={busy} onClick={confirm}>
            Blok {name}
          </Button>
        </div>
      }
    >
      {error && (
        <p role="alert" className="m-0 text-small text-err">
          {error}
        </p>
      )}
    </Sheet>
  )
}
