import { useState } from 'react'
import { Button, Sheet, Textarea } from '../../../components/ui'
import { joinErrorMessage } from '../../../features/groups'

const MESSAGE_MAX = 200

interface JoinSheetProps {
  open: boolean
  onClose: () => void
  groupName: string
}

function ErrorText({ children }: { children: string | null }) {
  if (!children) return null
  return (
    <p role="alert" className="m-0 text-small text-err">
      {children}
    </p>
  )
}

/** Konfirmasi gabung grup publik. Berhasil → `onJoined` (halaman pindah ke Chat Grup). */
export function JoinConfirmSheet({
  open,
  onClose,
  groupName,
  onConfirm,
  onJoined,
}: JoinSheetProps & { onConfirm: () => Promise<void>; onJoined: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onJoined()
    } catch (e) {
      setError(joinErrorMessage(e))
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={busy ? () => {} : onClose}
      title={`Gabung ${groupName}?`}
      description="Kamu langsung masuk ke chat grup dan bisa ikut sesi online. Anggota lain melihat nama dan jenjangmu."
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button className="flex-[1.4]" loading={busy} onClick={confirm}>
            Gabung
          </Button>
        </div>
      }
    >
      <ErrorText>{error}</ErrorText>
    </Sheet>
  )
}

/** Minta bergabung ke grup privat, dengan pesan opsional untuk admin. */
export function JoinRequestSheet({
  open,
  onClose,
  groupName,
  onSend,
}: JoinSheetProps & { onSend: (message: string) => Promise<void> }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onSend(message.trim())
      setMessage('')
      onClose()
    } catch (e) {
      setError(joinErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={busy ? () => {} : onClose}
      title={`Minta bergabung ke ${groupName}`}
      description="Grup ini privat. Admin meninjau permintaanmu dulu."
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button className="flex-[1.4]" loading={busy} onClick={send}>
            Kirim permintaan
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <Textarea
          label="Pesan untuk admin"
          optional
          rows={3}
          maxLength={MESSAGE_MAX}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Contoh: Halo, aku mahasiswa SI semester 3, lagi persiapan UTS Basis Data."
          hint={<span className="num">{`${message.length}/${MESSAGE_MAX}`}</span>}
        />
        <ErrorText>{error}</ErrorText>
      </div>
    </Sheet>
  )
}
