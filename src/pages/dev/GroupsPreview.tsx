import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout'
import { Avatar, Button, Card, Chip, Input } from '../../components/ui'
import { useAuth } from '../../features/auth'
import {
  canSendMessage,
  groupErrorMessage,
  isMockGroupData,
  useGroup,
  useGroupActions,
  useGroupMembers,
  useGroupMessages,
  useMyGroups,
  useMyMembership,
  type GroupDoc,
} from '../../features/groups'
import { MEDIA, useMediaQuery } from '../../hooks/useMediaQuery'
import { formatJam, formatRelatif } from '../../lib/date'
import type { GroupRole } from '../../types'

// Halaman dev untuk membuktikan hook data grup (Prompt 2.1) berjalan.
// Hanya terdaftar saat `npm run dev` (lihat router.tsx). Bukan layar produk.

const ROLE_LABEL: Record<GroupRole, string> = {
  owner: 'Pemilik',
  admin: 'Admin',
  member: 'Anggota',
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0 text-title">{title}</h2>
      {children}
    </section>
  )
}

function GroupRow({
  group,
  extra,
  onSelect,
}: {
  group: GroupDoc
  extra?: ReactNode
  onSelect: () => void
}) {
  return (
    <Card onClick={onSelect} padding="sm" className="press text-left">
      <div className="flex items-center gap-3">
        <Avatar name={group.name} shape="rounded" size="md" />
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-body font-semibold">{group.name}</p>
          <p className="m-0 text-caption text-muted">
            {group.topic} ·{' '}
            <span className="num">
              {group.memberCount}/{group.capacity}
            </span>{' '}
            anggota · {formatRelatif(group.lastActivityAt)}
          </p>
        </div>
        {extra}
      </div>
    </Card>
  )
}

function GroupDetail({ groupId }: { groupId: string }) {
  const { profile } = useAuth()
  const actions = useGroupActions()
  const { group, loading, error } = useGroup(groupId)
  const membership = useMyMembership(groupId)
  const { members } = useGroupMembers(membership.isMember ? groupId : undefined)
  const chat = useGroupMessages(membership.isMember ? groupId : undefined)
  const [text, setText] = useState('')
  const [feedback, setFeedback] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const names = useMemo(() => new Map(members.map((m) => [m.uid, m.displayName])), [members])

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true)
    setFeedback(null)
    try {
      await action()
      setFeedback(done)
    } catch (e) {
      setFeedback(groupErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function onSend(event: FormEvent) {
    event.preventDefault()
    await run(() => actions.sendMessage(groupId, text), 'Pesan terkirim.')
    setText('')
  }

  if (loading || membership.loading) return <p className="m-0 text-muted">Memuat grup…</p>
  if (error) return <p className="m-0 text-err">Gagal memuat grup: {error.message}</p>
  if (!group) return <p className="m-0 text-muted">Grup tidak ditemukan.</p>

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="m-0 text-title">{group.name}</p>
        <Chip>{group.visibility === 'public' ? 'Publik' : 'Privat'}</Chip>
        {group.studentOnly && <Chip variant="student" />}
      </div>
      <p className="m-0 text-small text-muted">{group.description}</p>
      <p className="m-0 text-label">
        Status kamu:{' '}
        <strong>
          {membership.role
            ? ROLE_LABEL[membership.role]
            : membership.joinRequestStatus === 'pending'
              ? 'Menunggu persetujuan'
              : 'Bukan anggota'}
        </strong>
      </p>

      <div className="flex flex-wrap gap-2">
        {!membership.isMember && group.visibility === 'public' && (
          <Button
            size="sm"
            loading={busy}
            onClick={() => run(() => actions.joinPublicGroup(groupId), 'Berhasil bergabung.')}
          >
            Gabung grup
          </Button>
        )}
        {!membership.isMember &&
          group.visibility === 'private' &&
          membership.joinRequestStatus !== 'pending' && (
            <Button
              size="sm"
              loading={busy}
              onClick={() => run(() => actions.requestToJoin(groupId), 'Permintaan terkirim.')}
            >
              Minta bergabung
            </Button>
          )}
        {membership.joinRequestStatus === 'pending' && !membership.isMember && (
          <Button
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() => run(() => actions.cancelJoinRequest(groupId), 'Permintaan dibatalkan.')}
          >
            Batalkan permintaan
          </Button>
        )}
        {membership.isMember && (
          <Button
            size="sm"
            variant="secondary"
            loading={busy}
            onClick={() => run(() => actions.leaveGroup(groupId), 'Kamu keluar dari grup.')}
          >
            Keluar grup
          </Button>
        )}
      </div>
      <p className="m-0 text-label text-muted" role="status">
        {feedback}
      </p>

      {membership.isMember && (
        <>
          <p className="m-0 text-label font-semibold">Anggota ({members.length})</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {members.map((m) => (
              <li key={m.uid} className="flex items-center gap-1.5 text-label">
                <Avatar name={m.displayName} src={m.photoURL} size="xs" />
                {m.displayName} <span className="text-muted">({ROLE_LABEL[m.role]})</span>
              </li>
            ))}
          </ul>

          <p className="m-0 text-label font-semibold">
            Pesan ({chat.messages.length}
            {chat.hasMore ? '+' : ''})
          </p>
          {chat.loading ? (
            <p className="m-0 text-muted">Memuat pesan…</p>
          ) : (
            <ol className="m-0 flex max-h-80 list-none flex-col gap-1.5 overflow-y-auto p-0">
              {chat.messages.map((m) => (
                <li key={m.id} className="text-small">
                  <span className="num text-caption text-muted">{formatJam(m.createdAt)} </span>
                  <strong>
                    {m.senderId === 'glooai' ? 'GlooAI' : (names.get(m.senderId) ?? m.senderId)}
                    :{' '}
                  </strong>
                  {m.deletedAt ? (
                    <em className="text-muted">Pesan dihapus</em>
                  ) : m.type === 'text' ? (
                    m.text
                  ) : (
                    `[${m.type}]`
                  )}
                  {m.pinned && <span className="text-caption text-muted"> · disematkan</span>}
                </li>
              ))}
            </ol>
          )}
          {chat.hasMore && (
            <Button size="sm" variant="link" loading={chat.loadingMore} onClick={chat.loadMore}>
              Muat pesan lama
            </Button>
          )}
          <form onSubmit={onSend} className="flex items-end gap-2">
            <Input
              label="Tulis pesan"
              value={text}
              onChange={(e) => setText(e.target.value)}
              containerClassName="flex-1"
              disabled={!canSendMessage(membership.member, null)}
            />
            <Button type="submit" loading={busy} disabled={!text.trim() || !profile}>
              Kirim pesan
            </Button>
          </form>
        </>
      )}
    </Card>
  )
}

export default function GroupsPreview() {
  const { status, profile } = useAuth()
  const actions = useGroupActions()
  const [params, setParams] = useSearchParams()
  const selected = params.get('grup') ?? undefined
  const select = (id: string) => setParams({ grup: id })
  const mine = useMyGroups()
  const [explore, setExplore] = useState<GroupDoc[] | null>(null)
  const [exploreError, setExploreError] = useState<string | null>(null)
  const { listGroups } = actions
  const isTablet = useMediaQuery(MEDIA.tablet)

  useEffect(() => {
    let active = true
    listGroups().then(
      (page) => active && setExplore(page.groups),
      (e: unknown) => active && setExploreError(e instanceof Error ? e.message : String(e)),
    )
    return () => {
      active = false
    }
  }, [listGroups, mine.groups.length])

  const detail = selected ? <GroupDetail key={selected} groupId={selected} /> : null

  return (
    // Mobile: satu kolom, detail di tengah daftar. Tablet/desktop: daftar 380/460px + panel
    // detail, sama dengan Jelajah grup di prototipe.
    <div className="flex flex-col md:grid md:min-h-svh md:grid-cols-[380px_minmax(0,1fr)] lg:grid-cols-[460px_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-5 px-4 pb-10 md:border-r md:border-line">
        <PageHeader title="Data grup (dev)" subtitle="Pratinjau hook Batch 2.1" back="/dev/ui" />

        <Card padding="sm" className="flex flex-col gap-1 text-label">
          <p className="m-0">
            Sumber data:{' '}
            <strong>{isMockGroupData ? 'Dummy (VITE_USE_MOCK_DATA)' : 'Firestore'}</strong>
          </p>
          <p className="m-0">
            User: <strong>{profile?.displayName ?? '–'}</strong> · status {status}
            {profile ? ` · akun ${profile.accountMode === 'student' ? 'pelajar' : 'dewasa'}` : ''}
          </p>
        </Card>

        <Section title={`Grup saya (${mine.groups.length})`}>
          {mine.loading && <p className="m-0 text-muted">Memuat…</p>}
          {mine.error && <p className="m-0 text-err">{mine.error.message}</p>}
          {mine.groups.map(({ group, member }) => (
            <GroupRow
              key={group.id}
              group={group}
              onSelect={() => select(group.id)}
              extra={<Chip>{ROLE_LABEL[member.role]}</Chip>}
            />
          ))}
        </Section>

        {!isTablet && detail && <Section title="Grup terpilih">{detail}</Section>}

        <Section title="Jelajah (listGroups)">
          {exploreError && <p className="m-0 text-err">{exploreError}</p>}
          {!explore && !exploreError && <p className="m-0 text-muted">Memuat…</p>}
          {explore?.map((group) => (
            <GroupRow
              key={group.id}
              group={group}
              onSelect={() => select(group.id)}
              extra={
                group.studentOnly ? (
                  <Chip variant="student" />
                ) : group.visibility === 'private' ? (
                  <Chip>Privat</Chip>
                ) : group.memberCount >= group.capacity ? (
                  <Chip>Penuh</Chip>
                ) : undefined
              }
            />
          ))}
        </Section>
      </div>
      {isTablet && (
        <section aria-label="Detail grup" className="min-w-0 px-6 py-6 lg:px-10">
          {detail ?? (
            <p className="m-0 pt-20 text-center text-muted">
              Pilih grup di sebelah kiri untuk melihat detailnya.
            </p>
          )}
        </section>
      )}
    </div>
  )
}
