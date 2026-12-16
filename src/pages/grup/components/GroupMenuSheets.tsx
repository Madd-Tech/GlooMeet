import { useState, type ReactNode } from 'react'
import { Copy, Flag, LogOut, Settings } from 'lucide-react'
import { Button, Sheet } from '../../../components/ui'
import { groupErrorMessage } from '../../../features/groups'

interface MenuItemProps {
  icon: ReactNode
  children: ReactNode
  hint?: string
  onClick?: () => void
  to?: string
  disabled?: boolean
}

function MenuItem({ icon, children, hint, onClick, to, disabled }: MenuItemProps) {
  const className = 'w-full justify-start gap-3 rounded-field px-3 text-left'
  const content = (
    <span className="flex flex-col items-start">
      <span>{children}</span>
      {hint && <span className="text-caption font-normal text-muted">{hint}</span>}
    </span>
  )
  if (to) {
    return (
      <Button variant="ghost" to={to} leftIcon={icon} className={className}>
        {content}
      </Button>
    )
  }
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      disabled={disabled}
      leftIcon={icon}
      className={className}
    >
      {content}
    </Button>
  )
}

export interface GroupMenuSheetProps {
  open: boolean
  onClose: () => void
  groupId: string
  canOpenSettings: boolean
  isMember: boolean
  onCopyLink: () => void
  onLeave: () => void
  /** Buka sheet lapor grup. Kosong = tidak tampil (mis. mode terbatas). */
  onReport?: () => void
}

/** Menu ⋯ di Detail Grup. */
export function GroupMenuSheet({
  open,
  onClose,
  groupId,
  canOpenSettings,
  isMember,
  onCopyLink,
  onLeave,
  onReport,
}: GroupMenuSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Menu grup">
      <div className="flex flex-col gap-1">
        <MenuItem icon={<Copy aria-hidden />} onClick={onCopyLink}>
          Salin link grup
        </MenuItem>
        {canOpenSettings && (
          <MenuItem icon={<Settings aria-hidden />} to={`/grup/${groupId}/pengaturan`}>
            Pengaturan grup
          </MenuItem>
        )}
        {isMember && (
          <MenuItem icon={<LogOut aria-hidden />} onClick={onLeave}>
            Keluar grup
          </MenuItem>
        )}
        {onReport && (
          <MenuItem icon={<Flag aria-hidden />} onClick={onReport}>
            Laporkan grup
          </MenuItem>
        )}
      </div>
    </Sheet>
  )
}

export interface LeaveGroupSheetProps {
  open: boolean
  onClose: () => void
  groupId: string
  groupName: string
  isOwner: boolean
  onLeave: () => Promise<void>
}

/** Konfirmasi keluar grup. Pemilik diminta menyerahkan kepemilikan dulu. */
export function LeaveGroupSheet({
  open,
  onClose,
  groupId,
  groupName,
  isOwner,
  onLeave,
}: LeaveGroupSheetProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function leave() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onLeave()
      onClose()
    } catch (e) {
      setError(groupErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (isOwner) {
    return (
      <Sheet
        open={open}
        onClose={onClose}
        title="Serahkan kepemilikan dulu"
        description="Kamu pemilik grup ini. Sebelum keluar, pilih anggota lain sebagai pemilik baru di Pengaturan grup. Setelah itu kamu bisa keluar."
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Tutup
            </Button>
            <Button className="flex-[1.4]" to={`/grup/${groupId}/pengaturan`}>
              Buka pengaturan
            </Button>
          </div>
        }
      />
    )
  }

  return (
    <Sheet
      open={open}
      onClose={busy ? () => {} : onClose}
      title={`Keluar dari ${groupName}?`}
      description="Kamu tidak lagi menerima pesan grup ini. Kalau grupnya privat, kamu perlu minta bergabung lagi untuk masuk."
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button variant="danger" className="flex-[1.4]" loading={busy} onClick={leave}>
            Keluar grup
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
