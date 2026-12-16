import { useState } from 'react'
import { Button, Checkbox, RadioCard, Sheet, Textarea } from '../../../components/ui'
import { useAuth } from '../../auth'
import { CATEGORY_LABELS } from '../labels'
import { moderationErrorMessage } from '../moderationErrors'
import { REPORT_CATEGORIES, REPORT_NOTE_MAX } from '../moderationRules'
import type { ReportSubject } from '../types'
import { useBlockActions, useBlockedUsers } from '../useBlockedUsers'
import { useMySanction } from '../useMySanction'
import { useReportActions } from '../useReportActions'
import type { ReportCategory } from '../../../types'

export interface ReportSheetProps {
  /** Yang dilaporkan; `null` = sheet tertutup. Siapkan dengan `reportForMessage` dkk. */
  subject: ReportSubject | null
  onClose: () => void
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name

function sheetTitle(subject: ReportSubject) {
  if (subject.target.kind === 'group') return 'Laporkan grup'
  if (subject.target.kind === 'groupMessage' || subject.target.kind === 'chatMessage') {
    return `Laporkan pesan ${firstName(subject.name)}`
  }
  return `Laporkan ${firstName(subject.name)}`
}

/**
 * Sheet lapor: alasan (7 kategori), catatan opsional maks. 500 karakter, dan pilihan
 * "Blok juga orang ini". Bukti diambil dari `subject`.
 */
export function ReportSheet({ subject, onClose }: ReportSheetProps) {
  return (
    <ReportSheetBody
      key={subject ? JSON.stringify(subject.target) : 'tutup'}
      subject={subject}
      onClose={onClose}
    />
  )
}

function ReportSheetBody({ subject, onClose }: ReportSheetProps) {
  const me = useAuth().firebaseUser?.uid
  const { submitReport, reportsLeft } = useReportActions()
  const { isBlocked } = useBlockedUsers()
  const { blockUser } = useBlockActions()
  const { limits } = useMySanction()
  const [category, setCategory] = useState<ReportCategory | null>(null)
  const [note, setNote] = useState('')
  const [alsoBlock, setAlsoBlock] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [triedSubmit, setTriedSubmit] = useState(false)
  const [sent, setSent] = useState<null | { blocked: boolean; blockError: boolean }>(null)

  if (!subject) return <Sheet open={false} onClose={onClose} title="" />

  const reportedUid = subject.reportedUid
  const canBlock = !!reportedUid && reportedUid !== me && !isBlocked(reportedUid)
  const tooLong = note.trim().length > REPORT_NOTE_MAX
  const outOfQuota = reportsLeft <= 0
  const close = () => {
    if (!busy) onClose()
  }

  async function submit() {
    setTriedSubmit(true)
    if (busy || !subject || !category || tooLong || outOfQuota || !limits.write) return
    setBusy(true)
    setError('')
    try {
      await submitReport({ ...subject, category, note })
      let blockError = false
      if (alsoBlock && canBlock && reportedUid) {
        try {
          await blockUser(reportedUid, { displayName: subject.name })
        } catch {
          blockError = true
        }
      }
      setSent({ blocked: alsoBlock && canBlock && !blockError, blockError })
    } catch (e) {
      setError(moderationErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <Sheet
        open
        onClose={onClose}
        title="Laporan terkirim"
        footer={
          <Button fullWidth onClick={onClose}>
            Tutup
          </Button>
        }
      >
        <div className="flex flex-col gap-2" role="status">
          <p className="m-0 text-body">
            Laporanmu sudah kami terima. Identitasmu tidak ditampilkan ke orang yang kamu laporkan.
          </p>
          {sent.blocked && (
            <p className="m-0 text-small text-muted">
              {firstName(subject.name)} juga sudah kamu blok. Pesannya disembunyikan darimu.
            </p>
          )}
          {sent.blockError && (
            <p className="m-0 text-small text-err">
              Blokir belum berhasil. Coba lagi dari menu pesan.
            </p>
          )}
        </div>
      </Sheet>
    )
  }

  const blockedReason = !limits.write
    ? 'Akunmu sedang diblokir, jadi belum bisa mengirim laporan.'
    : outOfQuota
      ? 'Kamu sudah mengirim 10 laporan hari ini. Coba lagi besok.'
      : ''

  return (
    <Sheet
      className="md:max-w-2xl"
      open
      onClose={close}
      title={sheetTitle(subject)}
      description="Laporan bersifat rahasia. Tim moderator meninjau laporan dari atau tentang akun pelajar lebih dulu."
      footer={
        <Button
          fullWidth
          loading={busy}
          disabled={!!blockedReason}
          onClick={submit}
        >
          Kirim laporan
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <fieldset className="m-0 grid min-w-0 grid-cols-1 gap-1 border-0 p-0 md:grid-cols-2">
          <legend className="mb-2 p-0 text-label font-medium text-ink">Alasan laporan</legend>
          {REPORT_CATEGORIES.map((key) => (
            <RadioCard
              className="min-h-11 rounded-field border-transparent bg-surface px-2 py-2 has-checked:border-transparent has-checked:bg-surface-2 has-checked:ring-0"
              key={key}
              name="alasan-laporan"
              value={key}
              title={CATEGORY_LABELS[key]}
              checked={category === key}
              disabled={busy}
              onChange={() => setCategory(key)}
              aria-invalid={triedSubmit && !category ? true : undefined}
            />
          ))}
          {triedSubmit && !category && (
            <p role="alert" className="m-0 text-label font-medium text-err">
              Pilih alasan laporan dulu.
            </p>
          )}
        </fieldset>
        <Textarea
          label="Catatan"
          optional
          rows={3}
          value={note}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
          hint={
            <span className="num">
              Ceritakan singkat apa yang terjadi. {note.trim().length}/{REPORT_NOTE_MAX}
            </span>
          }
          error={tooLong ? `Catatan maksimal ${REPORT_NOTE_MAX} karakter.` : undefined}
        />
        {canBlock && (
          <Checkbox
            label="Blok juga orang ini"
            hint="Pesannya disembunyikan darimu dan dia tidak bisa mengirim permintaan chat. Dia tidak diberi tahu."
            checked={alsoBlock}
            disabled={busy}
            onChange={(e) => setAlsoBlock(e.target.checked)}
          />
        )}
        {reportsLeft > 0 && reportsLeft <= 3 && limits.write && (
          <p className="num m-0 text-small text-muted">Sisa {reportsLeft} laporan hari ini.</p>
        )}
        {blockedReason && (
          <p role="status" className="m-0 text-small text-ink">
            {blockedReason}
          </p>
        )}
        {error && (
          <p role="alert" className="m-0 text-small text-err">
            {error}
          </p>
        )}
      </form>
    </Sheet>
  )
}
