import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, MessageSquarePlus } from 'lucide-react'
import { PageHeader, ThemeToggle } from '../../components/layout'
import {
  Avatar,
  Button,
  Card,
  IconButton,
  Input,
  SegmentedControl,
  Sheet,
} from '../../components/ui'
import { isMockAuth } from '../../features/auth'
import { useIncomingChatRequests, useOutgoingChatRequests } from '../../features/directMessages'
import { useRequestContacts } from '../../features/directMessages/useRequestContacts'
import { RequestCard } from '../../features/directMessages/RequestCard'
import { inboxPath, requestPath, sentPath } from '../../features/directMessages/requestPresentation'
import { isMockGroupData } from '../../features/groups/service'
import { extraMember } from '../../features/directMessages/mockData'
import { useMessagingUid } from '../../features/messaging/useMessaging'
import { now } from '../../features/sessions/clock'
import { cn } from '../../lib/cn'

export default function Permintaan() {
  const uid = useMessagingUid()
  const [attempt, retry] = useState(0)
  return <Inbox key={uid + ':' + attempt} retry={() => retry((n) => n + 1)} />
}
function Inbox({ retry }: { retry: () => void }) {
  const [params] = useSearchParams()
  const sent = params.get('arah') === 'terkirim'
  const navigate = useNavigate()
  const location = useLocation()
  const [time] = useState(now)
  const [notice, setNotice] = useState<{ message: string; chat?: string }>()
  const [open, setOpen] = useState(false)
  const [query, search] = useState('')
  const contacts = useRequestContacts()
  const incoming = useIncomingChatRequests()
  const outgoing = useOutgoingChatRequests()
  const result = sent ? outgoing : incoming
  const matches = [...contacts.contacts.values()].filter((x) =>
    x.person.displayName.toLowerCase().includes(query.trim().toLowerCase()),
  )
  function show() {
    search('')
    setOpen(true)
  }
  return (
    <>
      <PageHeader
        back="/pesan"
        title="Permintaan chat"
        subtitle="Hanya kamu yang melihat"
        className={cn(isMockAuth && 'pt-8')}
        actions={
          <>
            <IconButton
              label="Pilih penerima"
              icon={<MessageSquarePlus aria-hidden />}
              onClick={show}
            />
            <ThemeToggle className="md:hidden" />
          </>
        }
      />
      <div className="grid gap-3 px-4 pt-3">
        <SegmentedControl<'masuk' | 'terkirim'>
          name="arah"
          label="Daftar permintaan"
          hideLabel
          value={sent ? 'terkirim' : 'masuk'}
          options={['masuk', 'terkirim']}
          format={(v) => (v === 'masuk' ? 'Masuk · ' + incoming.requests.length : 'Terkirim')}
          onChange={(v) => {
            setNotice(undefined)
            navigate(v === 'masuk' ? inboxPath : sentPath, { replace: true })
          }}
        />
        {notice ? (
          <Card role="status" className="grid gap-2 text-small">
            {notice.message}
            {notice.chat && (
              <Button to={'/pesan/' + encodeURIComponent(notice.chat)}>Buka chat pribadi</Button>
            )}
          </Card>
        ) : sent && location.state?.sentTo ? (
          <p role="status" className="m-0 text-small">
            Permintaan dikirim ke {location.state.sentTo}.
          </p>
        ) : null}
        {result.error ? (
          <>
            <p role="alert">Permintaan belum bisa dimuat.</p>
            <Button onClick={retry}>Coba lagi</Button>
          </>
        ) : result.loading ? (
          <p role="status">Memuat permintaan…</p>
        ) : !result.requests.length ? (
          <p className="my-5 text-center text-small text-muted">
            {sent ? 'Kamu belum mengirim permintaan.' : 'Belum ada permintaan masuk.'}
          </p>
        ) : (
          result.requests.map((r) => {
            const other = sent ? r.toUid : r.fromUid
            const person =
              contacts.contacts.get(other)?.person ??
              (isMockGroupData ? extraMember(r.originGroupId, other) : undefined)
            return (
              <RequestCard
                key={r.id}
                request={r}
                person={person ?? undefined}
                sent={sent}
                time={time}
                done={(message, chat) => setNotice({ message, chat })}
              />
            )
          })
        )}
        <Button onClick={show} variant="secondary" leftIcon={<MessageSquarePlus aria-hidden />}>
          Kirim permintaan chat
        </Button>
      </div>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Pilih penerima"
        description="Pilih anggota dari grup yang sama denganmu."
      >
        <div className="grid gap-2">
          <Input
            type="search"
            label="Cari anggota"
            placeholder="Ketik nama anggota"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {contacts.error ? (
            <p role="alert">Daftar anggota belum bisa dimuat.</p>
          ) : contacts.loading ? (
            <p role="status">Memuat anggota…</p>
          ) : !matches.length ? (
            <p role="status">Tidak ada anggota yang cocok.</p>
          ) : (
            matches.map(({ person, group }) => (
              <Card
                key={person.uid}
                padding="sm"
                className="flex items-center gap-3 rounded-tile bg-bg shadow-none"
                to={requestPath(person.uid, group.id)}
              >
                <Avatar name={person.displayName} src={person.photoURL} />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-medium">{person.displayName}</span>
                  <span className="block text-caption text-muted">{group.name}</span>
                </span>
                <ChevronRight aria-hidden className="size-4 text-muted" />
              </Card>
            ))
          )}
        </div>
      </Sheet>
    </>
  )
}
