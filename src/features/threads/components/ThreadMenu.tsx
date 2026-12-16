import { useState } from 'react'
import {
  Bell,
  BellOff,
  CheckCheck,
  Ellipsis,
  Flag,
  MessagesSquare,
  Pencil,
  RotateCcw,
} from 'lucide-react'
import { Button, IconButton, Input, Sheet } from '../../../components/ui'
import type { Message, Thread } from '../../../types'
import type { ChatContext } from '../../groups/chat/chatTypes'
import { ReportSheet, reportForMessage } from '../../moderation'
import { canManageThread } from '../../messaging/messagingRules'
import { followThread, unfollowThread, resolveThread, reopenThread, renameThread } from '../service'

export function ThreadMenu({
  thread,
  context,
  root,
  canWrite,
}: {
  thread: Thread
  context: ChatContext
  root: Message
  canWrite: boolean
}) {
  const [panel, setPanel] = useState<'menu' | 'rename' | 'report' | null>(null)
  const [title, setTitle] = useState(thread.title)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { groupId, id, status } = thread
  const { member } = context
  const following = thread.followerUids.includes(member.uid)
  const manage = canWrite && canManageThread(thread, member.uid, member.role)
  const done = status === 'resolved'
  function close() {
    if (!busy) {
      setPanel(null)
      setError('')
    }
  }
  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
      setPanel(null)
    } catch {
      setError('Perubahan belum tersimpan. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <IconButton
        label="Menu utas"
        icon={<Ellipsis aria-hidden />}
        onClick={() => setPanel('menu')}
      />
      {panel === 'report' ? (
        <ReportSheet subject={reportForMessage(groupId, root)} onClose={close} />
      ) : (
        <Sheet
          open={!!panel}
          title={panel === 'rename' ? 'Ubah judul utas' : 'Menu utas'}
          onClose={close}
        >
          {panel === 'rename' ? (
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                void run(() => renameThread(groupId, id, title))
              }}
            >
              <Input
                label="Judul utas"
                hint="Gunakan 3–80 karakter."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
              />
              <Button type="submit" loading={busy} disabled={Array.from(title.trim()).length < 3}>
                Simpan perubahan
              </Button>
            </form>
          ) : (
            <div className="flex flex-col gap-1 [&>*]:justify-start">
              <Button
                variant="ghost"
                leftIcon={<MessagesSquare aria-hidden />}
                to={'/grup/' + groupId + '/chat?pesan=' + encodeURIComponent(id)}
                replace
              >
                Lihat di chat grup
              </Button>
              {canWrite && (
                <Button
                  variant="ghost"
                  disabled={busy}
                  leftIcon={following ? <BellOff aria-hidden /> : <Bell aria-hidden />}
                  onClick={() =>
                    run(() => (following ? unfollowThread : followThread)(groupId, id))
                  }
                >
                  {following ? 'Berhenti mengikuti utas' : 'Ikuti utas'}
                </Button>
              )}
              {manage && (
                <>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    leftIcon={<Pencil aria-hidden />}
                    onClick={() => {
                      setTitle(thread.title)
                      setPanel('rename')
                    }}
                  >
                    Ubah judul utas
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    leftIcon={done ? <RotateCcw aria-hidden /> : <CheckCheck aria-hidden />}
                    onClick={() => run(() => (done ? reopenThread : resolveThread)(groupId, id))}
                  >
                    {done ? 'Buka lagi utas' : 'Tandai selesai'}
                  </Button>
                </>
              )}
              {canWrite && root.senderId !== member.uid && (
                <Button
                  variant="ghost"
                  disabled={busy}
                  leftIcon={<Flag aria-hidden />}
                  className="text-err"
                  onClick={() => setPanel('report')}
                >
                  Laporkan utas
                </Button>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="text-small text-err">
              {error}
            </p>
          )}
        </Sheet>
      )}
    </>
  )
}
