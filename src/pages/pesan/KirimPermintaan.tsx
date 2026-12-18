import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Info, Send } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Avatar, Button, Card, RadioCard, Sheet, Textarea } from '../../components/ui'
import { useMessagingUid } from '../../features/messaging/useMessaging'
import { DAILY_REQUEST_LIMIT } from '../../features/messaging/messagingRules'
import { sendChatRequest } from '../../features/directMessages'
import {
  checkReason,
  inboxPath,
  reasonLimit,
  requestNotice,
  requestPath,
  sentPath,
} from '../../features/directMessages/requestPresentation'
import { useRequestEligibility } from '../../features/directMessages/useRequestEligibility'
import { chatId } from '../../lib/firestore/paths'
import { isMockAuth } from '../../features/auth'
import { cn } from '../../lib/cn'

const roles = { owner: 'Pemilik grup', admin: 'Admin grup', member: 'Anggota' }

export default function KirimPermintaan({ profile = false }: { profile?: boolean }) {
  const { userId = '' } = useParams()
  const uid = useMessagingUid()
  const [params] = useSearchParams()

  return (
    <Request
      key={[uid, userId].join(':')}
      profile={profile}
      other={userId}
      uid={uid ?? ''}
      preferred={params.get('grup') ?? ''}
    />
  )
}

interface Props {
  profile: boolean
  other: string
  uid: string
  preferred: string
}
function Request({ profile, other, uid, preferred }: Props) {
  const navigate = useNavigate()
  const result = useRequestEligibility(other)
  const data = result.data
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reason, setReason] = useState('')
  const [chosen, choose] = useState(preferred)
  const origin = data?.origins.find((x) => x.group.id === chosen) ?? data?.origins[0]
  const person = origin?.target
  const name = person?.displayName.split(' ')[0] || 'anggota ini'
  const count = Array.from(reason.normalize('NFKC').trim()).length
  const issue = checkReason(reason)
  const close = () => {
    if (busy) return
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(inboxPath, { replace: true })
  }
  async function send() {
    if (!origin || data?.status !== 'ok' || busy || issue) return
    setBusy(true)
    setError('')
    try {
      await sendChatRequest({ toUid: other, originGroupId: origin.group.id, reason })
      navigate(sentPath, { replace: true, state: { sentTo: person?.displayName } })
    } catch {
      result.refresh()
      setError('Permintaan belum terkirim. Periksa koneksimu dan coba lagi.')
    } finally {
      setBusy(false)
    }
  }
  const unavailable = result.loading ? (
    <p role="status">Memeriksa grup bersama…</p>
  ) : !data ? (
    <>
      <p role="alert">Data permintaan belum bisa dimuat.</p>
      <Button onClick={result.refresh}>Coba lagi</Button>
    </>
  ) : data.status !== 'ok' ? (
    <>
      <p role="status" className="m-0 text-small text-muted">
        {requestNotice(data.status, data.retryAt)}
      </p>
      {data.status === 'already_chatting' && (
        <Button to={'/pesan/' + encodeURIComponent(chatId(uid, other))}>Buka chat pribadi</Button>
      )}
      {data.status === 'pending_exists' && <Button to={sentPath}>Lihat permintaan terkirim</Button>}
      {data.status === 'incoming_pending' && <Button to={inboxPath}>Lihat permintaan masuk</Button>}
      {data.retryAt && <Button onClick={result.refresh}>Periksa lagi</Button>}
    </>
  ) : null
  return (
    <>
      <PageHeader
        title="Profil anggota"
        back
        backFallback={inboxPath}
        className={cn(isMockAuth && 'pt-8')}
      />
      <div className="px-4 py-5">
        <Card className="flex flex-col items-center gap-3 text-center">
          {person && (
            <>
              <Avatar size="lg" name={person.displayName} src={person.photoURL} />
              <h2 className="m-0 text-title">{person.displayName}</h2>
              <p className="m-0 text-small text-muted">{origin?.group.name}</p>
            </>
          )}
          {profile &&
            (unavailable ?? (
              <Button to={requestPath(other, origin?.group.id)} leftIcon={<Send aria-hidden />}>
                Kirim permintaan chat
              </Button>
            ))}
        </Card>
      </div>
      {!profile && (
        <Sheet
          open
          hideCloseButton
          onClose={close}
          title={
            <span className="flex items-center gap-3">
              {person && <Avatar name={person.displayName} src={person.photoURL} />}
              <span className="min-w-0 text-lead font-semibold wrap-anywhere">
                Kirim permintaan chat{person ? ' ke ' + name : ''}
                {data?.status === 'ok' && (
                  <span className="mt-0.5 block text-small font-normal text-muted">
                    Chat baru terbuka kalau {name} menerima.
                  </span>
                )}
              </span>
            </span>
          }
        >
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            {unavailable ??
              (data && origin && (
                <>
                  <fieldset disabled={busy} className="m-0 grid min-w-0 gap-2 border-0 p-0">
                    <legend className="mb-2 text-label font-medium">Grup asal</legend>
                    {data.origins.map(({ group, target }) => (
                      <RadioCard
                        key={group.id}
                        name="grup"
                        title={group.name}
                        description={roles[target.role] + ' · ' + group.memberCount + ' anggota'}
                        value={group.id}
                        checked={origin.group.id === group.id}
                        onChange={() => choose(group.id)}
                      />
                    ))}
                  </fieldset>
                  <div className="relative">
                    <span className="num absolute top-0 right-0 text-caption text-muted">
                      {count}/{reasonLimit}
                    </span>
                    <Textarea
                      label="Alasan, satu kalimat"
                      placeholder="Contoh: Mau latihan soal JOIN bareng sebelum UTS?"
                      rows={3}
                      value={reason}
                      readOnly={busy}
                      onChange={(e) => {
                        setReason(e.target.value)
                        setError('')
                      }}
                      error={reason ? (issue ?? undefined) : undefined}
                    />
                  </div>
                  <Card
                    padding="sm"
                    className="flex items-start gap-2 rounded-tile bg-bg text-small shadow-none"
                  >
                    <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                    <span>
                      Maks. {DAILY_REQUEST_LIMIT} permintaan per hari. Sisa{' '}
                      <strong className="num">{data.remaining}</strong> hari ini. Kalau ditolak,
                      kamu bisa mengirim lagi ke {name} setelah 7 hari.
                    </span>
                  </Card>
                  {error && (
                    <p role="alert" className="m-0 text-small text-err">
                      {error}
                    </p>
                  )}
                  <Button
                    type="submit"
                    leftIcon={<Send aria-hidden />}
                    loading={busy}
                    disabled={!!issue}
                  >
                    Kirim permintaan
                  </Button>
                </>
              ))}
            <Button type="button" variant="secondary" disabled={busy} onClick={close}>
              Batal
            </Button>
          </form>
        </Sheet>
      )}
    </>
  )
}
