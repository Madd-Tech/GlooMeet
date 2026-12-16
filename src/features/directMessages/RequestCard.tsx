import { useState } from 'react'
import { Check, Ellipsis } from 'lucide-react'
import { Avatar, Button, Card, IconButton, Sheet } from '../../components/ui'
import { formatJam, formatRelatif, formatTanggal } from '../../lib/date'
import { chatId } from '../../lib/firestore/paths'
import type { ChatRequest, GroupMember } from '../../types'
import { BlockConfirmSheet, ReportSheet, reportForMember } from '../moderation'
import { requestCooldownEndsAt } from '../messaging/messagingRules'
import { acceptChatRequest, cancelChatRequest, rejectChatRequest } from './service'
import { requestPath } from './requestPresentation'

type Action = 'accept' | 'reject' | 'cancel'
interface Props {
  request: ChatRequest
  sent: boolean
  person?: GroupMember
  time: number
  done: (message: string, chat?: string) => void
}
export function RequestCard({ request: r, sent, person, time, done }: Props) {
  const [busy, setBusy] = useState<Action>()
  const [error, setError] = useState('')
  const [menu, setMenu] = useState<'options' | 'block' | 'report' | 'cancel' | 'reject'>()
  const name = sent ? (person?.displayName ?? 'Anggota grup') : r.fromDisplayName
  const photo = sent ? person?.photoURL : r.fromPhotoURL
  const cooldown = requestCooldownEndsAt(r)
  const waiting = cooldown !== null && cooldown > time
  const target = { uid: r.fromUid, displayName: name, photoURL: photo }
  const close = () => {
    if (!busy) setMenu(undefined)
  }
  async function run(action: Action) {
    if (busy) return
    setBusy(action)
    setError('')
    try {
      if (action === 'accept') {
        const id = await acceptChatRequest(r.fromUid)
        done('Permintaan ' + name + ' diterima.', id)
      } else if (action === 'reject') {
        await rejectChatRequest(r.fromUid)
        done('Permintaan ditolak tanpa memberi tahu pengirim.')
      } else {
        await cancelChatRequest(r.toUid)
        done('Permintaan dibatalkan. Kuota hari ini tetap terpakai.')
      }
    } catch {
      setError('Tindakan belum berhasil. Periksa koneksi dan status permintaan.')
    } finally {
      setMenu(undefined)
      setBusy(undefined)
    }
  }
  return (
    <Card
      as="article"
      padding="sm"
      className="grid gap-3 rounded-tile"
      aria-label={(sent ? 'Permintaan ke ' : 'Permintaan dari ') + name}
    >
      <div className="flex items-center gap-2">
        <Avatar name={name} src={photo} size="sm" />
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-body font-semibold wrap-anywhere">{name}</h2>
          <p className="m-0 text-caption text-muted">
            dari grup {r.originGroupName} · {formatRelatif(r.createdAt, time)}
          </p>
        </div>
      </div>
      <p className="m-0 rounded-field bg-bg p-3 text-small wrap-anywhere">“{r.reason}”</p>
      {sent ? (
        <>
          <p className="m-0 text-small font-medium">
            {{ pending: 'Menunggu', accepted: 'Diterima', rejected: 'Tidak diterima' }[r.status]}
          </p>
          {r.status === 'pending' ? (
            <Button variant="secondary" size="sm" onClick={() => setMenu('cancel')}>
              Batalkan permintaan
            </Button>
          ) : r.status === 'accepted' ? (
            <Button size="sm" to={'/pesan/' + encodeURIComponent(chatId(r.fromUid, r.toUid))}>
              Buka chat pribadi
            </Button>
          ) : waiting ? (
            <p className="m-0 text-caption text-muted">
              Kamu bisa mengirim lagi pada {formatTanggal(cooldown)} pukul {formatJam(cooldown)}{' '}
              WIB.
            </p>
          ) : (
            <Button size="sm" variant="secondary" to={requestPath(r.toUid, r.originGroupId)}>
              Kirim lagi
            </Button>
          )}
        </>
      ) : (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="flex-1"
            loading={busy === 'accept'}
            disabled={!!busy}
            leftIcon={<Check aria-hidden />}
            onClick={() => run('accept')}
          >
            Terima
          </Button>
          <Button
            size="sm"
            className="flex-1"
            variant="secondary"
            disabled={!!busy}
            onClick={() => setMenu('reject')}
          >
            Tolak
          </Button>
          <IconButton
            label={'Opsi permintaan ' + name}
            icon={<Ellipsis aria-hidden />}
            onClick={() => setMenu('options')}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="m-0 text-small text-err">
          {error}
        </p>
      )}
      <Sheet
        open={menu === 'reject' || menu === 'cancel'}
        title={menu === 'reject' ? 'Tolak permintaan ini?' : 'Batalkan permintaan ini?'}
        onClose={close}
      >
        <p className="mt-0 text-small">
          {menu === 'reject'
            ? 'Pengirim tidak mendapat notifikasi dan baru bisa mengirim lagi setelah 7 hari.'
            : 'Kuota yang sudah digunakan hari ini tidak dikembalikan.'}
        </p>
        <div className="grid gap-2">
          <Button
            variant="danger"
            loading={!!busy}
            onClick={() => run(menu === 'reject' ? 'reject' : 'cancel')}
          >
            {menu === 'reject' ? 'Tolak permintaan' : 'Ya, batalkan'}
          </Button>
          <Button variant="secondary" onClick={close}>
            Kembali
          </Button>
        </div>
      </Sheet>
      <Sheet open={menu === 'options'} onClose={close} title={name}>
        <div className="grid gap-1">
          <Button variant="ghost" to={'/orang/' + encodeURIComponent(r.fromUid)}>
            Lihat profil
          </Button>
          {person && (
            <Button variant="ghost" onClick={() => setMenu('report')}>
              Laporkan anggota
            </Button>
          )}
          <Button variant="ghost" onClick={() => setMenu('block')}>
            Blokir anggota
          </Button>
        </div>
      </Sheet>
      <BlockConfirmSheet
        target={menu === 'block' ? target : null}
        onClose={close}
        onBlocked={(message) => done(message)}
      />
      <ReportSheet
        subject={menu === 'report' && person ? reportForMember(r.originGroupId, person) : null}
        onClose={close}
      />
    </Card>
  )
}
