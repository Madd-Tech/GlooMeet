import { isMockAuth } from '../../features/auth'
import { useState } from 'react'
import { Check, CircleAlert, RotateCw, ShieldCheck } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Button, Card, Chip, SegmentedControl, Skeleton } from '../../components/ui'
import {
  CATEGORY_LABELS,
  QUEUE_LABELS,
  STATUS_LABELS,
  useIsModerator,
  useReportQueue,
  type QueueFilter,
  type ReportDoc,
} from '../../features/moderation'
import { cn } from '../../lib/cn'
import { formatRelatif } from '../../lib/date'
import NotFound from '../NotFound'
import { PriorityChip } from './moderasi/PriorityChip'
import { targetLabel } from './moderasi/reportLabels'

const FILTERS: QueueFilter[] = ['new', 'review', 'done']

const EMPTY_TEXT: Record<QueueFilter, { title: string; body: string }> = {
  new: { title: 'Antrean kosong', body: 'Laporan baru akan muncul di sini.' },
  review: {
    title: 'Tidak ada yang sedang ditinjau',
    body: 'Laporan yang sudah dibuka tapi belum diputuskan ada di sini.',
  },
  done: {
    title: 'Belum ada laporan selesai',
    body: 'Laporan yang ditolak atau sudah disanksi ada di sini.',
  },
}

/**
 * Antrean laporan untuk moderator platform (`moderators/{uid}`).
 * Selain moderator melihat 404 biasa, bukan pesan "kamu bukan moderator".
 */
export default function Moderasi() {
  const { isModerator, loading } = useIsModerator()
  if (loading) return <GateSkeleton />
  if (!isModerator) return <NotFound />
  return <Queue />
}

export function GateSkeleton() {
  return (
    <div role="status" aria-label="Memuat" className="flex flex-col gap-3 px-4 pt-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-26" />
      <Skeleton className="h-26" />
    </div>
  )
}

function Queue() {
  const [filter, setFilter] = useState<QueueFilter>('new')
  const [attempt, setAttempt] = useState(0)
  return (
    <div className="flex flex-col">
      <PageHeader className={isMockAuth ? 'pt-8' : undefined}
        title="Moderasi"
        subtitle="Moderator platform"
        back="/profil"
        backLabel="Kembali ke Profil"
      />
      <div className="flex flex-col gap-4 px-4 pb-8">
        <SegmentedControl
          name="queue"
          label="Filter antrean"
          hideLabel
          options={FILTERS}
          value={filter}
          format={(f) => QUEUE_LABELS[f]}
          onChange={setFilter}
        />
        <p className="m-0 flex items-start gap-2 text-small text-muted">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0" />
          Laporan dari atau tentang akun pelajar selalu di atas dan wajib ditinjau dalam 2 jam.
        </p>
        <QueueList
          key={`${filter}-${attempt}`}
          filter={filter}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </div>
    </div>
  )
}

function QueueList({ filter, onRetry }: { filter: QueueFilter; onRetry: () => void }) {
  const { reports, loading, error } = useReportQueue(filter)
  const high = reports.filter((r) => r.priority === 'high').length

  if (loading) {
    return (
      <div role="status" aria-label="Memuat antrean" className="flex flex-col gap-2.5">
        <Skeleton className="h-26" />
        <Skeleton className="h-26" />
        <Skeleton className="h-26" />
      </div>
    )
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2.5 px-2 py-7 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-err-bg text-err">
          <CircleAlert aria-hidden className="size-6.5" />
        </span>
        <h2 className="m-0 text-title font-semibold">Antrean gagal dimuat</h2>
        <p className="m-0 text-body text-muted">Tidak ada laporan yang hilang. Coba muat ulang.</p>
        <Button variant="secondary" leftIcon={<RotateCw aria-hidden />} onClick={onRetry}>
          Coba lagi
        </Button>
      </div>
    )
  }
  if (reports.length === 0) {
    const text = EMPTY_TEXT[filter]
    return (
      <div className="flex flex-col items-center gap-2.5 px-2 py-7 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-surface text-ink shadow-soft">
          <Check aria-hidden className="size-6.5" />
        </span>
        <h2 className="m-0 text-title font-semibold">{text.title}</h2>
        <p className="m-0 text-body text-muted">{text.body}</p>
      </div>
    )
  }
  return (
    <>
      <div role="status" className="grid grid-cols-2 gap-2">
        <Card padding="sm">
          <strong className="num block text-title font-medium">{reports.length}</strong>
          <span className="text-caption text-muted">Laporan ditampilkan</span>
        </Card>
        <Card padding="sm">
          <strong className="num block text-title font-medium text-err">{high}</strong>
          <span className="text-caption text-muted">Prioritas tinggi</span>
        </Card>
      </div>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2 xl:grid-cols-3">
        {reports.map((r) => (
          <li key={r.id}>
            <ReportCard report={r} />
          </li>
        ))}
      </ul>
    </>
  )
}

function ReportCard({ report }: { report: ReportDoc }) {
  const high = report.priority === 'high'
  const name = report.evidence.targetName ?? 'Tanpa nama'
  return (
    <Card
      to={`/moderasi/${report.id}`}
      className={cn('press flex h-full flex-col gap-2 wrap-anywhere', high && 'ring-2 ring-err')}
    >
      <span className="flex flex-wrap items-center gap-1.5">
        {high && <PriorityChip report={report} />}
        <Chip>{targetLabel(report.target)}</Chip>
        <span className="num ml-auto text-caption text-muted">
          {formatRelatif(report.createdAt)}
        </span>
      </span>
      <span className="text-body font-semibold">{CATEGORY_LABELS[report.category]}</span>
      <span className="text-small text-muted">
        Terlapor: <strong className="font-medium text-ink">{name}</strong>
      </span>
      {report.status !== 'open' && (
        <Chip className="self-start bg-surface-2">{STATUS_LABELS[report.status]}</Chip>
      )}
    </Card>
  )
}
