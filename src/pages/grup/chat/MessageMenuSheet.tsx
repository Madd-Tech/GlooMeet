import { useState } from 'react'
import { Button, Sheet } from '../../../components/ui'
import {
  canManageMembers,
  groupErrorMessage,
  useGroupActions,
  type GroupMemberDoc,
  type MessageDoc,
} from '../../../features/groups'
import {
  BlockConfirmSheet,
  ReportSheet,
  reportForMessage,
  useBlockedUsers,
} from '../../../features/moderation'
import type { ChatContext } from '../../../features/groups/chat/chatTypes'
import { chatSlot } from '../../../features/groups/chat/chatSlots'

interface Props {
  context: ChatContext
  message: MessageDoc
  /** Dokumen anggota pengirim, bila masih anggota. */
  sender?: GroupMemberDoc
  close: () => void
}

export function MessageMenuSheet({ context, message, sender, close }: Props) {
  const actions = useGroupActions()
  const { isBlocked } = useBlockedUsers()
  const [confirm, setConfirm] = useState(false)
  const [next, setNext] = useState<'report' | 'block' | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const { group, member } = context
  const admin = canManageMembers(member.role)
  async function run(key: string, action: () => Promise<void>) {
    if (busy) return
    setBusy(key)
    setError('')
    try {
      await action()
      if (key === 'copy') setCopied(true)
      else close()
    } catch (e) {
      setError(key === 'copy' ? 'Teks belum bisa disalin. Coba lagi.' : groupErrorMessage(e))
    } finally {
      setBusy('')
    }
  }
  const text = message.type === 'text' ? message.text : ''
  const fromOther = message.senderId !== member.uid && message.senderId !== 'glooai'
  const senderName = sender?.displayName ?? message.senderDisplayName ?? 'Mantan anggota'
  const first = senderName.split(' ')[0]
  if (next === 'report') {
    return (
      <ReportSheet subject={reportForMessage(group.id, message, sender)} onClose={close} />
    )
  }
  if (next === 'block') {
    return (
      <BlockConfirmSheet
        target={{
          uid: message.senderId,
          displayName: senderName,
          photoURL: sender?.photoURL ?? message.senderPhotoURL,
        }}
        onClose={close}
      />
    )
  }
  return (
    <Sheet
      open
      title={confirm ? 'Hapus pesan ini?' : 'Menu pesan'}
      onClose={() => {
        if (!busy) close()
      }}
    >
      <div className="flex flex-col gap-2">
        {confirm && admin ? (
          <>
            <p className="m-0 text-small text-muted">
              Pesan berikut akan dihapus untuk semua anggota.
            </p>
            <blockquote className="mx-0 my-2 max-h-48 overflow-auto rounded-field bg-bg p-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
              {text || 'Pesan ini belum didukung di versi ini'}
            </blockquote>
            <Button
              variant="danger"
              loading={busy === 'delete'}
              onClick={() => run('delete', () => actions.deleteMessage(group.id, message.id))}
            >
              Hapus pesan
            </Button>
            <Button variant="ghost" disabled={!!busy} onClick={close}>
              Batal
            </Button>
          </>
        ) : (
          <>
            {text && (
              <Button
                variant="ghost"
                disabled={!!busy}
                onClick={() => run('copy', () => navigator.clipboard.writeText(text))}
              >
                {copied ? 'Teks disalin' : 'Salin teks'}
              </Button>
            )}
            {admin && (
              <>
                <Button
                  variant="ghost"
                  disabled={!!busy}
                  loading={busy === 'pin'}
                  onClick={() =>
                    run('pin', () => actions.setPinned(group.id, message.id, !message.pinned))
                  }
                >
                  {message.pinned ? 'Lepas pin' : 'Pin'}
                </Button>
                <Button
                  variant="danger"
                  disabled={!!busy}
                  onClick={() => {
                    setError('')
                    setConfirm(true)
                  }}
                >
                  Hapus
                </Button>
              </>
            )}
            {chatSlot('messageActions', { ...context, message, close })}
            {fromOther && (
              <>
                <Button variant="ghost" disabled={!!busy} onClick={() => setNext('report')}>
                  Laporkan pesan ini
                </Button>
                {!isBlocked(message.senderId) && (
                  <Button variant="ghost" disabled={!!busy} onClick={() => setNext('block')}>
                    Blok {first}
                  </Button>
                )}
              </>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="text-small text-err">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  )
}
