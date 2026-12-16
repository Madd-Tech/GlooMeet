import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Plus, SearchX, ChevronDown, Sparkles, Search } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout'
import { Button, Chip, Input, RadioCard, Sheet, Skeleton } from '../../components/ui'
import { useAuth, useIsLimitedMode } from '../../features/auth'
import {
  EXPLORE_PAGE_SIZE,
  LEVEL_FILTERS,
  LEVEL_LABEL,
  pickRecommendations,
  searchGroups,
  useGroupActions,
  useMyGroups,
  type GroupDoc,
} from '../../features/groups'
import { INTEREST_TAGS } from '../../features/onboarding/interestTags'
import { MEDIA, useMediaQuery } from '../../hooks/useMediaQuery'
import type { GroupTargetLevel } from '../../types'
import { GroupCard } from './components/GroupCard'
import { GroupDetailPane } from './components/GroupDetailPane'

interface ListState {
  /** Filter + percobaan yang menghasilkan data ini; beda dengan sekarang = sedang memuat. */
  key: string
  groups: GroupDoc[]
  nextCursor: string | null
  failed: boolean
}

type FilterSheet = 'topic' | 'level' | null

/**
 * Jelajah Grup (/grup): rekomendasi dari minat, semua grup dengan filter topik dan
 * jenjang, cari nama di grup yang sudah dimuat, dan "Muat lebih banyak".
 * Mulai tablet, kartu membuka detail di panel kanan (?grup=id).
 */
export default function JelajahGrup() {
  const { profile } = useAuth()
  const limited = useIsLimitedMode()
  // Pesan dari halaman yang mengarahkan ke sini (mis. Buat Grup saat mode terbatas).
  const notice = (useLocation().state as { notice?: string } | null)?.notice ?? null
  const { listGroups, listRecommendedGroups } = useGroupActions()
  const isTablet = useMediaQuery(MEDIA.tablet)
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('grup')

  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState<string | null>(null)
  const [level, setLevel] = useState<GroupTargetLevel | null>(null)
  const [sheet, setSheet] = useState<FilterSheet>(null)
  const [attempt, setAttempt] = useState(0)

  // Semua grup
  const key = `${topic ?? ''}|${level ?? ''}|${attempt}`
  const [list, setList] = useState<ListState | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const filter = { topic: topic ?? undefined, level: level ?? undefined }
    listGroups({ ...filter, pageSize: EXPLORE_PAGE_SIZE }).then(
      (page) => active && setList({ key, ...page, failed: false }),
      () => active && setList({ key, groups: [], nextCursor: null, failed: true }),
    )
    return () => {
      active = false
    }
  }, [listGroups, key, topic, level])

  const current = list?.key === key ? list : null

  async function loadMore() {
    if (!current?.nextCursor || loadingMore) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const page = await listGroups({
        topic: topic ?? undefined,
        level: level ?? undefined,
        pageSize: EXPLORE_PAGE_SIZE,
        cursor: current.nextCursor,
      })
      setList((prev) => {
        if (!prev || prev.key !== key) return prev
        const seen = new Set(prev.groups.map((g) => g.id))
        return {
          ...prev,
          groups: [...prev.groups, ...page.groups.filter((g) => !seen.has(g.id))],
          nextCursor: page.nextCursor,
        }
      })
    } catch {
      setMoreError('Grup berikutnya belum bisa dimuat. Coba lagi.')
    } finally {
      setLoadingMore(false)
    }
  }

  // Rekomendasi: hanya untuk akun lengkap yang punya minat.
  const interests = useMemo(() => profile?.interests ?? [], [profile?.interests])
  const interestsKey = interests.join('|')
  const canRecommend = !limited && interests.length > 0
  const [recs, setRecs] = useState<{ key: string; groups: GroupDoc[] } | null>(null)

  useEffect(() => {
    if (!canRecommend) return
    let active = true
    listRecommendedGroups().then(
      (groups) => active && setRecs({ key: interestsKey, groups }),
      () => active && setRecs({ key: interestsKey, groups: [] }),
    )
    return () => {
      active = false
    }
  }, [canRecommend, interestsKey, listRecommendedGroups])

  const myGroups = useMyGroups()
  const myIds = useMemo(() => new Set(myGroups.groups.map((g) => g.group.id)), [myGroups.groups])

  const anyFilter = topic !== null || level !== null || query.trim() !== ''
  const recommended =
    canRecommend && !anyFilter && recs?.key === interestsKey
      ? pickRecommendations(recs.groups, myIds)
      : []
  const visible = current ? searchGroups(current.groups, query) : []

  function resetFilters() {
    setQuery('')
    setTopic(null)
    setLevel(null)
  }

  function cardProps(group: GroupDoc) {
    return {
      group,
      joined: myIds.has(group.id),
      ...(isTablet && {
        onSelect: () => setParams({ grup: group.id }),
        selected: selectedId === group.id,
      }),
    }
  }

  const createButton = !limited && (
    <Button size="sm" to="/grup/baru" leftIcon={<Plus aria-hidden />}>
      Buat grup
    </Button>
  )

  const listColumn = (
    <div className="flex min-w-0 flex-col gap-5 pb-8 md:border-r md:border-line">
      <PageHeader
        title="Jelajah grup"
        back
        backFallback="/jadwal"
        backLabel="Kembali"
        actions={createButton || undefined}
      />

      {notice && (
        <p role="status" className="m-0 mx-4 rounded-tile bg-surface p-3.5 text-small shadow-soft">
          {notice}
        </p>
      )}

      <div className="flex flex-col gap-3 px-4">
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute bottom-3.5 left-4 z-10 size-5 text-muted"
          />
          <Input
            className="bg-surface pl-11"
            type="search"
            label="Cari grup"
            placeholder="Cari nama grup atau topik"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip shape="tag" selected={topic !== null} onSelectedChange={() => setSheet('topic')}>
            {topic ?? 'Topik'}
            <ChevronDown aria-hidden />
          </Chip>
          <Chip shape="tag" selected={level !== null} onSelectedChange={() => setSheet('level')}>
            {level ? LEVEL_LABEL[level] : 'Jenjang'}
            <ChevronDown aria-hidden />
          </Chip>
          {anyFilter && (
            <Button variant="link" size="sm" onClick={resetFilters}>
              Reset filter
            </Button>
          )}
        </div>
      </div>

      {recommended.length > 0 && (
        <section aria-labelledby="rekomendasi-h" className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5 px-4">
            <h2
              id="rekomendasi-h"
              className="m-0 flex items-center gap-2 font-display text-lead font-semibold"
            >
              <Sparkles aria-hidden className="size-4" /> Rekomendasi untukmu
            </h2>
            <p className="m-0 text-caption text-muted">Dipilih dari minat di profilmu.</p>
          </div>
          <ul className="m-0 flex list-none snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-3">
            {recommended.map((group) => (
              <li key={group.id} className="w-64 max-w-full shrink-0 snap-start">
                <GroupCard {...cardProps(group)} recommendation className="h-full" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="semua-h" className="flex flex-col gap-3 px-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="semua-h" className="m-0 text-title font-semibold">
            Semua grup
          </h2>
          {current && !current.failed && (
            <span aria-live="polite" className="num text-caption text-muted">
              {visible.length} grup
            </span>
          )}
        </div>

        {!current ? (
          <div aria-busy className="flex flex-col gap-3">
            <span className="sr-only">Memuat grup…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-3 rounded-card bg-surface p-3 shadow-soft">
                <span className="flex items-center gap-2.5">
                  <Skeleton className="size-10 rounded-field" />
                  <span className="flex flex-1 flex-col gap-1.5">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </span>
                </span>
                <Skeleton className="h-6 w-2/3 rounded-pill" />
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        ) : current.failed ? (
          <EmptyState
            title="Grup belum bisa dimuat"
            text="Periksa koneksi internetmu, lalu coba lagi."
          >
            <Button variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
              Coba lagi
            </Button>
          </EmptyState>
        ) : visible.length === 0 ? (
          <EmptyState
            title="Belum ada grup yang cocok"
            text={
              limited
                ? 'Coba kata lain atau longgarkan filternya.'
                : 'Coba kata lain atau longgarkan filternya. Bisa juga bikin grupmu sendiri.'
            }
          >
            {anyFilter && (
              <Button variant="secondary" onClick={resetFilters}>
                Reset filter
              </Button>
            )}
            {createButton}
          </EmptyState>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {visible.map((group) => (
              <li key={group.id}>
                <GroupCard {...cardProps(group)} />
              </li>
            ))}
          </ul>
        )}

        {current && !current.failed && query.trim() !== '' && current.nextCursor && (
          <p className="m-0 text-caption text-muted">
            Hasil pencarian hanya dari grup yang sudah dimuat. Muat lebih banyak untuk mencari di
            grup lainnya.
          </p>
        )}
        {current?.nextCursor && (
          <Button variant="secondary" fullWidth loading={loadingMore} onClick={loadMore}>
            Muat lebih banyak
          </Button>
        )}
        {moreError && (
          <p role="alert" className="m-0 text-small text-err">
            {moreError}
          </p>
        )}
        {current && !current.failed && visible.length > 0 && (
          <p className="m-0 text-center text-caption text-muted">
            Grup khusus pelajar hanya bisa dilihat dan diikuti akun pelajar.
          </p>
        )}
      </section>

      <FilterOptionsSheet
        open={sheet === 'topic'}
        onClose={() => setSheet(null)}
        title="Topik"
        name="filter-topik"
        options={INTEREST_TAGS.map((tag) => ({ value: tag, label: tag }))}
        value={topic}
        onChange={setTopic}
      />
      <FilterOptionsSheet
        open={sheet === 'level'}
        onClose={() => setSheet(null)}
        title="Jenjang"
        name="filter-jenjang"
        options={LEVEL_FILTERS.map((l) => ({ value: l, label: LEVEL_LABEL[l] }))}
        value={level}
        onChange={setLevel}
      />
    </div>
  )

  if (!isTablet) return listColumn

  return (
    // Kolom daftar lebih lebar dari prototipe (380/460) supaya kartu rekomendasi tidak
    // terpotong di tepi panel detail; mulai xl, dua kartu tampil utuh.
    <div className="grid min-h-svh grid-cols-[calc(var(--spacing)*100)_minmax(0,1fr)] lg:grid-cols-[calc(var(--spacing)*130)_minmax(0,1fr)] xl:grid-cols-[calc(var(--spacing)*160)_minmax(0,1fr)]">
      {listColumn}
      <section aria-label="Detail grup" className="sticky top-0 h-svh overflow-y-auto">
        {selectedId ? (
          <GroupDetailPane key={selectedId} groupId={selectedId} variant="pane" />
        ) : (
          <p className="m-0 px-6 pt-24 text-center text-small text-muted">
            Pilih grup di sebelah kiri untuk melihat detailnya.
          </p>
        )}
      </section>
    </div>
  )
}

function EmptyState({
  title,
  text,
  children,
}: {
  title: string
  text: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-5 py-10 text-center shadow-soft">
      <SearchX aria-hidden className="size-8 text-muted" />
      <h3 className="m-0 font-display text-title font-semibold">{title}</h3>
      <p className="m-0 text-small text-muted">{text}</p>
      <div className="flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  )
}

function FilterOptionsSheet<T extends string>({
  open,
  onClose,
  title,
  name,
  options,
  value,
  onChange,
}: {
  open: boolean
  onClose: () => void
  title: string
  name: string
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T | null) => void
}) {
  function pick(next: T | null) {
    onChange(next)
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="sr-only">{title}</legend>
        <RadioCard name={name} title="Semua" checked={value === null} onChange={() => pick(null)} />
        {options.map((o) => (
          <RadioCard
            key={o.value}
            name={name}
            title={o.label}
            checked={value === o.value}
            onChange={() => pick(o.value)}
          />
        ))}
      </fieldset>
    </Sheet>
  )
}
