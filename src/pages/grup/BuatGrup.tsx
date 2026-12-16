import { useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { PageHeader } from '../../components/layout'
import {
  Button,
  Card,
  Chip,
  Input,
  SegmentedControl,
  Slider,
  RadioCard,
  Skeleton,
  Switch,
  Textarea,
} from '../../components/ui'
import { useAuth, useIsLimitedMode } from '../../features/auth'
import {
  DESCRIPTION_MAX,
  LEVEL_FILTERS,
  LEVEL_LABEL,
  MAX_GROUPS_PER_DAY,
  NAME_MAX,
  canCreateStudentOnlyGroup,
  groupErrorMessage,
  useCreateGroupGate,
  useGroupActions,
  type GroupDoc,
} from '../../features/groups'
import { INTEREST_TAGS } from '../../features/onboarding/interestTags'
import type { GroupVisibility } from '../../types'
import { SimilarGroupsSheet } from './components/SimilarGroupsSheet'
import {
  FIELD_ORDER,
  initialForm,
  toNewGroup,
  validateCreateGroup,
  type CreateGroupField,
  type CreateGroupForm,
} from './createGroupForm'

const VISIBILITY_OPTIONS: { value: GroupVisibility; title: string; description: string }[] = [
  {
    value: 'public',
    title: 'Publik',
    description: 'Muncul di Jelajah, siapa saja bisa langsung gabung.',
  },
  {
    value: 'private',
    title: 'Privat',
    description: 'Muncul di Jelajah, tapi admin menyetujui tiap permintaan.',
  },
]

type Busy = 'idle' | 'checking' | 'creating'

/**
 * Buat Grup (/grup/baru). Mode terbatas, belum onboarding, atau sedang disanksi
 * diarahkan ke Jelajah dengan pesan. Kuota 3 grup per hari mengunci form.
 * "Buat grup" mengecek grup serupa dulu; berhasil → Chat Grup yang baru.
 */
export default function BuatGrup() {
  const { profile } = useAuth()
  const limited = useIsLimitedMode()
  const gate = useCreateGroupGate()

  if (gate.block === 'limited_mode') {
    const notice = limited
      ? 'Verifikasi emailmu dulu untuk membuat grup.'
      : 'Lengkapi profilmu dulu untuk membuat grup.'
    return <Navigate to="/grup" replace state={{ notice }} />
  }
  if (!gate.loading && gate.block === 'sanctioned') {
    return (
      <Navigate
        to="/grup"
        replace
        state={{ notice: 'Akunmu sedang dibatasi, jadi belum bisa membuat grup baru.' }}
      />
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4 md:-mb-10">
      <PageHeader title="Buat grup" back backFallback="/grup" backLabel="Kembali" />
      {gate.loading ? (
        <div className="flex flex-col gap-4 px-4" aria-busy="true" aria-label="Memuat form">
          <Skeleton className="h-12" />
          <Skeleton className="h-24" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <CreateGroupFormView
          key={profile?.educationLevel ?? 'none'}
          initial={initialForm(profile?.educationLevel)}
          quotaReached={gate.block === 'quota_exceeded'}
        />
      )}
    </div>
  )
}

function CreateGroupFormView({
  initial,
  quotaReached,
}: {
  initial: CreateGroupForm
  quotaReached: boolean
}) {
  const navigate = useNavigate()
  const { viewer, findSimilarGroups, createGroup } = useGroupActions()
  const canStudentOnly = canCreateStudentOnlyGroup(viewer)

  const [form, setForm] = useState(initial)
  const [touched, setTouched] = useState<Partial<Record<CreateGroupField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState<Busy>('idle')
  const [similar, setSimilar] = useState<GroupDoc[]>([])
  const [similarOpen, setSimilarOpen] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const nameRef = useRef<HTMLInputElement>(null)
  const topicRef = useRef<HTMLDivElement>(null)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const capacityRef = useRef<HTMLInputElement>(null)

  const errors = validateCreateGroup(form)
  const shown = (field: CreateGroupField) =>
    submitted || touched[field] ? errors[field] : undefined
  const touch = (field: CreateGroupField) => setTouched((t) => ({ ...t, [field]: true }))
  const set = <K extends keyof CreateGroupForm>(key: K, value: CreateGroupForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  function focusField(field: CreateGroupField) {
    if (field === 'name') nameRef.current?.focus()
    if (field === 'description') descriptionRef.current?.focus()
    if (field === 'capacity') capacityRef.current?.focus()
    if (field === 'topic') topicRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
  }

  async function create() {
    setBusy('creating')
    setSaveError(null)
    try {
      const id = await createGroup(toNewGroup(form, canStudentOnly))
      navigate(`/grup/${id}/chat`, { replace: true })
    } catch (error) {
      setSaveError(groupErrorMessage(error))
      setBusy('idle')
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy !== 'idle' || quotaReached) return
    setSubmitted(true)
    const firstError = FIELD_ORDER.find((field) => errors[field])
    if (firstError) {
      focusField(firstError)
      return
    }
    setBusy('checking')
    setSaveError(null)
    let found: GroupDoc[] = []
    try {
      found = await findSimilarGroups(form.topic ?? '', form.targetLevel)
    } catch {
      // Cek grup serupa hanya saran; kalau gagal, lanjut buat grup.
    }
    if (found.length > 0) {
      setSimilar(found)
      setSimilarOpen(true)
      setBusy('idle')
      return
    }
    await create()
  }

  const descriptionLength = form.description.length

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-1 flex-col gap-4 px-4 [&_:focus]:scroll-mb-52 md:[&_:focus]:scroll-mb-24"
    >
      {quotaReached && (
        <p role="status" className="m-0 rounded-tile bg-hl-soft p-3.5 text-small shadow-soft">
          Kamu sudah membuat {MAX_GROUPS_PER_DAY} grup hari ini. Coba lagi besok.
        </p>
      )}

      <fieldset
        disabled={quotaReached}
        className="m-0 grid min-w-0 grid-cols-1 items-start gap-5 border-0 p-0 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      >
        <Card as="section" className="flex min-w-0 flex-col gap-4">
          <h2 className="m-0 flex items-center gap-2 font-display text-body font-medium">
            <span className="num grid size-7 place-items-center rounded-pill bg-acc text-acc-ink">
              1
            </span>
            Identitas grup
          </h2>
          <Input
            ref={nameRef}
            label="Nama grup"
            placeholder="Contoh: Basis Data Anti Panik"
            maxLength={NAME_MAX}
            autoComplete="off"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            onBlur={() => touch('name')}
            error={shown('name')}
          />

          <div className="flex flex-col gap-2">
            <span id="topik-label" className="text-label font-medium text-ink">
              Topik
            </span>
            <div
              ref={topicRef}
              role="group"
              aria-labelledby="topik-label"
              aria-describedby={shown('topic') ? 'topik-error' : undefined}
              className="flex flex-wrap gap-2"
            >
              {INTEREST_TAGS.map((tag) => (
                <Chip
                  className="px-3 text-label"
                  key={tag}
                  selected={form.topic === tag}
                  onSelectedChange={() => set('topic', tag)}
                >
                  {tag}
                </Chip>
              ))}
            </div>
            {shown('topic') && (
              <p id="topik-error" className="m-0 text-label font-medium text-err">
                {shown('topic')}
              </p>
            )}
          </div>

          <SegmentedControl
            label="Jenjang anggota"
            name="targetLevel"
            options={LEVEL_FILTERS}
            value={form.targetLevel}
            format={(level) => (level === 'general' ? 'Umum' : LEVEL_LABEL[level])}
            onChange={(level) => set('targetLevel', level)}
          />

          <Textarea
            ref={descriptionRef}
            label="Deskripsi"
            optional
            rows={3}
            placeholder="Tujuan grup, jadwal rutin, dan aturan singkat."
            maxLength={DESCRIPTION_MAX}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            onBlur={() => touch('description')}
            hint={
              <span className="num">
                {descriptionLength}/{DESCRIPTION_MAX}
              </span>
            }
            error={shown('description')}
          />
        </Card>
        <Card as="section" className="flex min-w-0 flex-col gap-4">
          <h2 className="m-0 flex items-center gap-2 font-display text-body font-medium">
            <span className="num grid size-7 place-items-center rounded-pill bg-acc text-acc-ink">
              2
            </span>
            Privasi dan kapasitas
          </h2>
          <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-label font-medium text-ink">Privasi</legend>
            {VISIBILITY_OPTIONS.map((option) => (
              <RadioCard
                key={option.value}
                name="visibility"
                value={option.value}
                title={option.title}
                description={option.description}
                checked={form.visibility === option.value}
                onChange={() => set('visibility', option.value)}
              />
            ))}
          </fieldset>

          <Input
            ref={capacityRef}
            type="number"
            inputMode="numeric"
            min={2}
            max={100}
            step={1}
            label="Kapasitas"
            hint="2–100 anggota. Bisa diubah pemilik atau admin kapan saja."
            value={form.capacity}
            onChange={(e) => set('capacity', e.target.value)}
            onBlur={() => touch('capacity')}
            error={shown('capacity')}
            className="num"
          />

          <Slider
            label="Atur kapasitas"
            min={2}
            max={100}
            value={form.capacity}
            onChange={(e) => set('capacity', e.target.value)}
            onBlur={() => touch('capacity')}
          />
          {canStudentOnly && (
            <Switch
              label="Khusus pelajar"
              description="Hanya akun pelajar yang bisa melihat dan bergabung. Pilihan ini tidak bisa diubah setelah grup dibuat."
              checked={form.studentOnly}
              onCheckedChange={(checked) => set('studentOnly', checked)}
            />
          )}
        </Card>
      </fieldset>

      {saveError && (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-tile bg-err-bg p-3.5 text-small text-err"
        >
          <p className="m-0 font-medium">{saveError}</p>
          <Button variant="secondary" size="sm" onClick={create}>
            Coba lagi
          </Button>
        </div>
      )}

      <div className="action-dock pointer-events-none -mx-4 mt-auto border-0 bg-transparent shadow-none md:flex md:justify-end">
        <Button
          type="submit"
          className="pointer-events-auto w-full md:max-w-sm"
          loading={busy !== 'idle'}
          disabled={quotaReached}
        >
          Buat grup
        </Button>
      </div>
      <SimilarGroupsSheet
        open={similarOpen}
        onClose={() => setSimilarOpen(false)}
        groups={similar}
        onCreateAnyway={() => {
          setSimilarOpen(false)
          void create()
        }}
      />
    </form>
  )
}
