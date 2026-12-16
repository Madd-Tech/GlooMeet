import { isMockAuth } from '../../../features/auth'
import { useEffect, useRef, useState } from 'react'
import { Link2, Trash2 } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { PageHeader } from '../../../components/layout'
import { Button, Card, Chip, RadioCard, Skeleton, Textarea } from '../../../components/ui'
import { useGroup } from '../../../features/groups'
import {
  CATEGORY_LABELS,
  DECISION_REASON_MAX,
  isClosedReport,
  LEVEL_DESCRIPTIONS,
  LEVEL_LABELS,
  messageText,
  moderationErrorMessage,
  publicSanctionReason,
  SANCTION_LEVELS,
  STATUS_LABELS,
  suggestNextLevel,
  useIsModerator,
  useMessageContext,
  useModeratorActions,
  useReport,
  useReportedUser,
  type ModeratorDecision,
  type ReportDoc,
} from '../../../features/moderation'
import { formatJam, formatRelatif, formatTanggal } from '../../../lib/date'
import type { ReportDecision, SanctionLevel } from '../../../types'
import NotFound from '../../NotFound'
import { GateSkeleton } from '../Moderasi'
import { PriorityChip } from './PriorityChip'
import { targetLabel } from './reportLabels'

type Choice = 'dismiss' | SanctionLevel

const MODE_LABEL = { student: 'akun pelajar', adult: 'akun dewasa' } as const

/** Detail laporan untuk moderator: bukti, konteks, riwayat terlapor, dan keputusan. */
export default function TinjauLaporan() {
  const { isModerator, loading } = useIsModerator()
  if (loading) return <GateSkeleton />
  if (!isModerator) return <NotFound />
  return <ReportReview />
}

function ReportReview() {
  const { laporanId } = useParams()
  const { report, loading, error } = useReport(laporanId)
  const { markInReview } = useModeratorActions()
  const marked = useRef(false)

  useEffect(() => {
    if (!report || report.status !== 'open' || marked.current) return
    marked.current = true
    // Gagal menandai tidak menghalangi peninjauan; statusnya ikut berubah saat diputuskan.
    markInReview(report.id).catch(() => {})
  }, [report, markInReview])

  return (
    <div className="flex flex-col">
      <PageHeader
        className={isMockAuth ? 'pt-8' : undefined}
        title="Tinjau laporan"
        back="/moderasi"
        backLabel="Kembali ke antrean"
      />
      <div className="flex flex-col gap-4 px-4 pb-8">
        {loading ? (
          <div role="status" aria-label="Memuat laporan" className="flex flex-col gap-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-32" />
            <Skeleton className="h-24" />
          </div>
        ) : error || !report ? (
          <p role="alert" className="m-0 text-body text-muted">
            Laporan ini tidak ditemukan atau belum bisa dimuat.
          </p>
        ) : (
          <ReportBody report={report} />
        )}
      </div>
    </div>
  )
}

function ReportBody({ report }: { report: ReportDoc }) {
  const closed = isClosedReport(report.status)
  const reporter = MODE_LABEL[report.reporterMode]
  return (
    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-1.5">
            {report.priority === 'high' && <PriorityChip report={report} long />}
            <Chip>{targetLabel(report.target)}</Chip>
            <Chip className="bg-surface-2">{STATUS_LABELS[report.status]}</Chip>
            <span className="num text-caption text-muted">{formatRelatif(report.createdAt)}</span>
          </span>
          <h2 className="m-0 font-display text-title font-semibold">
            {CATEGORY_LABELS[report.category]}
          </h2>
          <span className="text-small text-muted">
            Dilaporkan oleh {reporter} · identitas pelapor tidak ditampilkan ke terlapor
          </span>
        </div>

        {report.evidence.note && (
          <section aria-labelledby="catatan-pelapor" className="flex flex-col gap-1">
            <h3 id="catatan-pelapor" className="m-0 text-small font-semibold">
              Catatan pelapor
            </h3>
            <p className="m-0 text-body whitespace-pre-line wrap-anywhere">
              {report.evidence.note}
            </p>
          </section>
        )}

        <Evidence report={report} />
        {report.reportedUid && <AboutReported report={report} uid={report.reportedUid} />}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {report.actions && report.actions.length > 0 && <ActionLog actions={report.actions} />}
        {!closed && <DecisionForm report={report} />}
        {/* Selalu terpasang supaya pembaca layar mengumumkan hasil saat form tertutup. */}
        <p role="status" className="m-0 text-small font-medium empty:hidden">
          {closed && report.decision ? outcomeText(report.decision) : ''}
        </p>
      </div>
    </div>
  )
}

function Evidence({ report }: { report: ReportDoc }) {
  const { groupId, messageId, snapshotText, targetName, sentAt } = report.evidence
  const { group } = useGroup(groupId)
  const [showContext, setShowContext] = useState(false)
  const context = useMessageContext(
    showContext ? groupId : undefined,
    showContext ? messageId : undefined,
  )
  const at = context.messages.findIndex((m) => m.id === messageId)
  const before = at < 0 ? [] : context.messages.slice(0, at)
  const after = at < 0 ? [] : context.messages.slice(at + 1)
  const where = [
    group?.name ?? (groupId ? 'Grup' : undefined),
    sentAt ? `${formatTanggal(sentAt)}, ${formatJam(sentAt)}` : undefined,
  ]
    .filter(Boolean)
    .join(' · ')

  const line = (m: (typeof context.messages)[number]) => (
    <p
      key={m.id}
      className="m-0 rounded-field bg-surface px-2.5 py-1.5 text-small text-muted wrap-anywhere"
    >
      <strong className="font-medium text-ink">{m.senderDisplayName ?? 'Anggota'}:</strong>{' '}
      {m.deletedAt ? <em>pesan dihapus</em> : (messageText(m) ?? '[lampiran]')}
    </p>
  )

  return (
    <section
      aria-labelledby="bukti"
      className="flex flex-col gap-2 rounded-card bg-surface-2 p-3.5"
    >
      <h3 id="bukti" className="m-0 flex items-center gap-1.5 text-small font-semibold">
        <Link2 aria-hidden className="size-4" />
        Bukti tertaut
      </h3>
      {where && <span className="text-caption text-muted">{where}</span>}
      {showContext && context.loading && <Skeleton className="h-16" />}
      {showContext && before.map(line)}
      {snapshotText ? (
        <p className="m-0 rounded-field border-l-4 border-err bg-surface px-3 py-2.5 text-body wrap-anywhere">
          <strong className="font-medium">{targetName ?? 'Terlapor'}:</strong> {snapshotText}
        </p>
      ) : (
        <p className="m-0 text-body">
          {report.target.kind === 'group'
            ? `Laporan tentang grup ${targetName ?? ''}.`
            : `Laporan tentang ${targetName ?? 'anggota'}, tanpa pesan tertaut.`}
        </p>
      )}
      {showContext && after.map(line)}
      {showContext && context.error && (
        <p role="alert" className="m-0 text-small text-err">
          Konteks pesan belum bisa dimuat.{' '}
          <Button variant="link" size="sm" onClick={context.retry}>
            Coba lagi
          </Button>
        </p>
      )}
      {groupId && messageId && (
        <Button
          variant="link"
          size="sm"
          className="max-w-full self-start text-left whitespace-normal"
          aria-expanded={showContext}
          onClick={() => setShowContext((v) => !v)}
        >
          {showContext ? 'Sembunyikan konteks' : 'Tampilkan pesan sebelum dan sesudahnya'}
        </Button>
      )}
    </section>
  )
}

function AboutReported({ report, uid }: { report: ReportDoc; uid: string }) {
  const { sanction, reports, loading } = useReportedUser(uid)
  const others = reports.filter((r) => r.id !== report.id)
  const history = sanction?.history ?? []
  const historyText =
    history.length === 0
      ? 'Belum ada'
      : history.map((h) => `${LEVEL_LABELS[h.level]} (${formatTanggal(h.createdAt)})`).join(', ')
  const othersText =
    others.length === 0
      ? 'Tidak ada'
      : `${others.length} laporan (${others.filter((r) => r.status === 'dismissed').length} ditolak)`
  return (
    <Card as="section" aria-labelledby="tentang-terlapor" className="flex flex-col gap-2">
      <h3 id="tentang-terlapor" className="m-0 text-small font-semibold">
        Tentang terlapor
      </h3>
      {loading ? (
        <Skeleton className="h-16" />
      ) : (
        <dl className="m-0 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 text-small">
          <dt className="text-muted">Akun</dt>
          <dd className="m-0 font-medium">
            {report.evidence.targetName ?? 'Tanpa nama'}
            {report.reportedMode ? ` · ${MODE_LABEL[report.reportedMode]}` : ''}
          </dd>
          <dt className="text-muted">Riwayat sanksi</dt>
          <dd className="m-0 font-medium">{historyText}</dd>
          <dt className="text-muted">Laporan lain</dt>
          <dd className="num m-0 font-medium">{othersText}</dd>
        </dl>
      )}
      {/* TODO: "Umur akun" dari prototipe butuh users/{uid}.createdAt yang boleh dibaca moderator (Prompt 2.7). */}
    </Card>
  )
}

const ACTION_TEXT: Record<ReportDecision['action'], string> = {
  dismiss: 'Laporan ditolak',
  delete_message: 'Pesan dihapus',
  sanction: 'Sanksi',
}

function outcomeText(decision: ReportDecision): string {
  return decision.action === 'sanction' && decision.level
    ? `Laporan selesai: ${LEVEL_LABELS[decision.level]} diterapkan.`
    : 'Laporan ditolak dan ditutup.'
}

function ActionLog({ actions }: { actions: ReportDecision[] }) {
  return (
    <section aria-labelledby="riwayat-tindakan" className="flex flex-col gap-1.5">
      <h3 id="riwayat-tindakan" className="m-0 text-small font-semibold">
        Riwayat tindakan
      </h3>
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {actions.map((a, i) => (
          <li key={i} className="flex flex-col rounded-field bg-surface-2 px-3 py-2">
            <span className="text-small font-medium">
              {ACTION_TEXT[a.action]}
              {a.level ? `: ${LEVEL_LABELS[a.level]}` : ''}
            </span>
            <span className="text-small wrap-anywhere">{a.reason}</span>
            <span className="num text-caption text-muted">
              {formatTanggal(a.decidedAt)}, {formatJam(a.decidedAt)} WIB
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function DecisionForm({ report }: { report: ReportDoc }) {
  const { decide } = useModeratorActions()
  const { sanction } = useReportedUser(report.reportedUid)
  const suggested = suggestNextLevel(sanction?.history)
  const canSanction = !!report.reportedUid
  const [choice, setChoice] = useState<Choice | null>(null)
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState<'apply' | 'delete' | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const picked: Choice = choice ?? (canSanction ? suggested : 'dismiss')
  const name = report.evidence.targetName ?? 'Terlapor'
  const noteMissing = !note.trim()
  const noteTooLong = note.trim().length > DECISION_REASON_MAX
  const messageDeleted = report.actions?.some((a) => a.action === 'delete_message') ?? false
  const canDelete = report.target.kind === 'groupMessage' && !messageDeleted

  const impact =
    picked === 'dismiss'
      ? `Laporan ditutup. ${name} tidak diberi tahu.`
      : `${LEVEL_DESCRIPTIONS[picked]} ${name} melihat alasan "${publicSanctionReason(report.category)}" Catatanmu tidak ikut terlihat. Pelapor tidak diberi tahu detail sanksi.`

  async function run(kind: 'apply' | 'delete') {
    setTried(true)
    if (busy || noteMissing || noteTooLong) return
    const decision: ModeratorDecision =
      kind === 'delete'
        ? { action: 'delete_message', reason: note }
        : picked === 'dismiss'
          ? { action: 'dismiss', reason: note }
          : { action: 'sanction', level: picked, reason: note }
    setBusy(kind)
    setError('')
    setNotice('')
    try {
      await decide(report.id, decision)
      // TODO(Batch 5, A): kirim notifikasi sanksi ke terlapor lewat notifikasi Batch 5.
      setNotice(
        kind === 'delete'
          ? 'Pesan dihapus. Laporan masih terbuka sampai kamu memutuskan.'
          : picked === 'dismiss'
            ? 'Laporan ditolak.'
            : `${LEVEL_LABELS[picked]} diterapkan ke ${name}.`,
      )
      setTried(false)
      if (kind === 'delete') setNote('')
    } catch (e) {
      setError(moderationErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <section aria-labelledby="keputusan" className="flex flex-col gap-3">
      <fieldset className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
        <legend id="keputusan" className="mb-2 p-0 text-body font-semibold">
          Sanksi bertingkat
        </legend>
        <RadioCard
          className="rounded-field bg-surface has-checked:bg-hl-soft"
          name="keputusan"
          value="dismiss"
          checked={picked === 'dismiss'}
          disabled={!!busy}
          onChange={() => setChoice('dismiss')}
          title="Tolak laporan"
          description="Tidak melanggar aturan. Laporan ditutup tanpa tindakan."
        />
        {SANCTION_LEVELS.map((level) => (
          <RadioCard
            className="rounded-field bg-surface has-checked:bg-hl-soft"
            key={level}
            name="keputusan"
            value={level}
            checked={picked === level}
            disabled={!!busy || !canSanction}
            onChange={() => setChoice(level)}
            title={
              <>
                {LEVEL_LABELS[level]}
                {canSanction && level === suggested && (
                  <span className="ml-1.5 rounded-pill bg-hl-soft px-2 py-0.5 text-caption font-semibold">
                    Disarankan
                  </span>
                )}
              </>
            }
            description={LEVEL_DESCRIPTIONS[level]}
          />
        ))}
        {!canSanction && (
          <p className="m-0 text-small text-muted">
            Laporan grup belum bisa disanksi. Tolak laporan, atau tindak lanjuti lewat pemilik grup.
          </p>
        )}
      </fieldset>

      {/* TODO: switch "Teruskan ke tim keselamatan anak" dari prototipe, setelah alurnya ada. */}
      <Textarea
        label="Catatan moderator (wajib, hanya tim yang melihat)"
        rows={3}
        value={note}
        disabled={!!busy}
        onChange={(e) => setNote(e.target.value)}
        error={
          tried && noteMissing
            ? 'Tulis alasan keputusanmu dulu.'
            : noteTooLong
              ? `Catatan maksimal ${DECISION_REASON_MAX} karakter.`
              : undefined
        }
      />

      <div className="flex flex-col gap-1 rounded-field bg-hl-soft px-3 py-2.5 text-small">
        <span className="font-semibold">Dampaknya</span>
        <span>{impact}</span>
      </div>

      {error && (
        <p role="alert" className="m-0 text-small text-err">
          {error}
        </p>
      )}
      <p role="status" className="m-0 text-small font-medium empty:hidden">
        {notice}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button
          className="flex-1"
          loading={busy === 'apply'}
          disabled={!!busy}
          onClick={() => run('apply')}
        >
          {picked === 'dismiss' ? 'Tolak laporan' : 'Terapkan sanksi'}
        </Button>
        {canDelete && (
          <Button
            variant="secondary"
            leftIcon={<Trash2 aria-hidden />}
            loading={busy === 'delete'}
            disabled={!!busy}
            onClick={() => run('delete')}
          >
            Hapus pesan
          </Button>
        )}
        <Button variant="ghost" to="/moderasi" disabled={!!busy}>
          Nanti
        </Button>
      </div>
    </section>
  )
}
