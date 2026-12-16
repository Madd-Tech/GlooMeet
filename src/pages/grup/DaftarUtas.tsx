import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Bell, MessagesSquare, Search } from 'lucide-react'
import { PageHeader, ThemeToggle } from '../../components/layout'
import { Button, Chip, Input, SegmentedControl } from '../../components/ui'
import { isMockAuth } from '../../features/auth'
import { useDirectoryOrigins } from '../../features/threads/useDirectoryOrigins'
import { useChatAccess } from '../../features/groups/chat/useChatAccess'
import { useGroup, useGroupMembers } from '../../features/groups'
import { useBlockedUsers } from '../../features/moderation'
import { useReadMarkers } from '../../features/readState'
import { isUnread } from '../../features/messaging/messagingRules'
import { visibleThreads } from '../../features/threads/threadLinks'
import { filterThreads, type StatusFilter } from '../../features/threads/threadDirectory'
import { ThreadRow } from '../../features/threads/components/ThreadRow'
import { useThreadList } from '../../features/threads/useThreadList'
import { dayKey } from '../../lib/date'
import { now } from '../../features/sessions/clock'
import { cn } from '../../lib/cn'
import type { Thread } from '../../types'

const labels = { all: 'Semua', active: 'Aktif', resolved: 'Selesai' }
const pageSize = 20

export default function DaftarUtas() {
  const { grupId = '' } = useParams()
  const [attempt, retry] = useState(0)
  return <Directory key={grupId + ':' + attempt} id={grupId} retry={() => retry((n) => n + 1)} />
}

function Directory({ id, retry }: { id: string; retry: () => void }) {
  const { group, loading, error } = useGroup(id)
  const chat = useChatAccess(id)
  const member = chat.member
  const people = useGroupMembers(member ? id : undefined)
  const blocks = useBlockedUsers()
  // Cakupan sama dengan indeks chat. Pencarian juga menjangkau utas di luar halaman pertama.
  const since = group?.createdAt
  const query = useMemo(
    () => (member && since ? { kind: 'chat' as const, groupId: id, since } : null),
    [id, member, since],
  )
  const list = useThreadList(query)
  const origins = useDirectoryOrigins(
    id,
    member && chat.mode ? { uid: member.uid, mode: chat.mode } : undefined,
    list.threads,
  )
  const rows = useMemo(() => {
    const available = new Set(origins.data.map((m) => m.id))
    return visibleThreads(list.threads, origins.data, blocks.blockedUids).filter(
      (t) =>
        available.has(t.rootMessageId) &&
        (!t.contextMessageId || available.has(t.contextMessageId)),
    )
  }, [list.threads, origins.data, blocks.blockedUids])
  const names = useMemo(
    () => new Map(people.members.map((m) => [m.uid, m.displayName])),
    [people.members],
  )
  const failed = error || chat.error || blocks.error || list.error || origins.error
  const waiting = loading || chat.loading || blocks.loading || list.loading || origins.loading
  const back = '/grup/' + encodeURIComponent(id) + '/chat'
  return (
    <>
      <PageHeader
        back={back}
        backLabel="Kembali ke chat grup"
        title="Utas di grup ini"
        subtitle={group?.name}
        actions={<ThemeToggle className="md:hidden" />}
        className={cn('border-b border-line bg-surface', isMockAuth && 'pt-8')}
      />
      <div className="px-4 py-4">
        {failed ? (
          <div className="grid justify-items-center gap-3 py-10">
            <p role="alert">Daftar utas belum bisa dimuat.</p>
            <Button onClick={retry}>Coba lagi</Button>
          </div>
        ) : waiting ? (
          <p role="status">Memuat utas…</p>
        ) : !group || !member || member.accountMode !== chat.mode ? (
          <p role="status">Utas hanya tersedia untuk anggota grup.</p>
        ) : (
          <Results key={member.uid} uid={member.uid} rows={rows} names={names} back={back} />
        )}
      </div>
    </>
  )
}

function Results({
  uid,
  rows,
  names,
  back,
}: {
  uid: string
  rows: Thread[]
  names: Map<string, string>
  back: string
}) {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const value = params.get('status')
  const status: StatusFilter = value === 'active' || value === 'resolved' ? value : 'all'
  const following = params.get('diikuti') === '1'
  const { markers, loading, error } = useReadMarkers()
  const [today] = useState(() => dayKey(now()))
  const [limit, setLimit] = useState(pageSize)
  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    setLimit(pageSize)
  }
  const results = filterThreads(rows, uid, query, status, following)
  const filtered = !!query || following || status !== 'all'
  return (
    <>
      <div className="relative mb-3">
        <Input
          label="Cari utas"
          type="search"
          placeholder="Ketik judul utas"
          value={query}
          maxLength={80}
          onChange={(e) => update('q', e.target.value)}
          className="pl-11"
        />
        <Search
          aria-hidden
          className="pointer-events-none absolute bottom-4 left-4 size-4 text-muted"
        />
      </div>
      <SegmentedControl<StatusFilter>
        name="status"
        label="Status utas"
        hideLabel
        options={['all', 'active', 'resolved']}
        value={status}
        format={(v) => labels[v]}
        onChange={(v) => update('status', v === 'all' ? '' : v)}
      />
      <div className="my-3 flex items-center justify-between gap-2">
        <Chip
          icon={<Bell aria-hidden />}
          selected={following}
          onSelectedChange={(v) => update('diikuti', v ? '1' : '')}
        >
          Saya ikuti
        </Chip>
        <span role="status" className="num text-small text-muted">
          {results.length} utas
        </span>
      </div>
      {results.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <MessagesSquare aria-hidden className="size-8 text-muted" />
          <h2 className="m-0 text-body font-semibold">
            {filtered ? 'Tidak ada utas yang cocok' : 'Belum ada utas'}
          </h2>
          <p className="m-0 text-small text-muted">
            {filtered
              ? 'Coba kata lain atau ubah filter.'
              : 'Pilih “Balas di utas” dari menu pesan di chat grup.'}
          </p>
          {filtered ? (
            <Button
              variant="secondary"
              onClick={() => {
                const next = new URLSearchParams(params)
                for (const key of ['q', 'status', 'diikuti']) next.delete(key)
                setParams(next, { replace: true })
                setLimit(pageSize)
              }}
            >
              Hapus pencarian dan filter
            </Button>
          ) : (
            <Button to={back}>Buka chat grup</Button>
          )}
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0">
          {results.slice(0, limit).map((t) => (
            <li key={t.id}>
              <ThreadRow
                thread={t}
                author={names.get(t.createdBy)}
                detail={{
                  today,
                  following: t.followerUids.includes(uid),
                  unread:
                    !error &&
                    !loading &&
                    isUnread(
                      t.lastReplyAt,
                      t.lastReplySenderId,
                      markers.get(`thread:${t.groupId}:${t.id}`),
                      uid,
                    ),
                }}
              />
            </li>
          ))}
        </ul>
      )}
      {results.length > limit && (
        <Button
          className="mt-3"
          variant="secondary"
          fullWidth
          onClick={() => setLimit((n) => n + pageSize)}
        >
          Muat lebih banyak utas
        </Button>
      )}
    </>
  )
}
