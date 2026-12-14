import { useId, useState } from 'react'
import { Info, ShieldCheck } from 'lucide-react'
import { dayKey } from '../../lib/date'
import { Card, Chip, Input, RadioCard, Select, Switch } from '../ui'
import { filterInterestTags, MAX_INTERESTS } from '../../features/onboarding/interestTags'
import {
  ACCOUNT_CONSENT,
  COMMUNITY_RULES,
  EDUCATION_LEVELS,
  OPTIONAL_CONSENTS,
  STUDENT_RULES,
} from '../../features/onboarding/onboardingContent'
import {
  DISPLAY_NAME_MAX,
  type OnboardingAnswers,
  type OnboardingErrors,
} from '../../features/onboarding/onboardingState'
import { FieldError } from './FieldError'

interface StepProps {
  answers: OnboardingAnswers
  errors: OnboardingErrors
  update: (patch: Partial<OnboardingAnswers>) => void
}

/** Langkah 1: persetujuan data. "Data akun" wajib; sisanya opsional, default mati. */
export function StepConsents({ answers, update }: StepProps) {
  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        <li>
          <Card padding="sm" className="flex min-h-11 items-center gap-3 rounded-tile px-3.5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-body font-medium text-ink">{ACCOUNT_CONSENT.label}</span>
              <span className="text-caption text-muted">{ACCOUNT_CONSENT.description}</span>
            </div>
            <Chip>Wajib</Chip>
          </Card>
        </li>
        {OPTIONAL_CONSENTS.map((c) => (
          <li key={c.key}>
            <Card padding="sm" className="rounded-tile px-3.5">
              <Switch
                label={c.label}
                description={c.description}
                checked={answers.consents[c.key]}
                onCheckedChange={(on) => update({ consents: { ...answers.consents, [c.key]: on } })}
              />
            </Card>
          </li>
        ))}
      </ul>
      <p className="m-0 flex items-center gap-2 text-caption text-muted">
        <Info aria-hidden className="size-4 shrink-0" />
        Bisa kamu ubah kapan saja di Profil, bagian Privasi.
      </p>
    </div>
  )
}

/** Langkah 2: data diri. */
export function StepProfile({ answers, errors, update }: StepProps) {
  const levelErrorId = useId()
  const level = EDUCATION_LEVELS.find((l) => l.value === answers.educationLevel) ?? EDUCATION_LEVELS[0]

  return (
    <div className="flex flex-col gap-5">
      <Input
        label="Nama panggilan"
        name="displayName"
        autoComplete="nickname"
        maxLength={DISPLAY_NAME_MAX}
        placeholder="Contoh: Nabila"
        hint="Tampil di grup dan profilmu."
        value={answers.displayName}
        onChange={(e) => update({ displayName: e.target.value })}
        error={errors.displayName}
      />
      <BirthDateField
        value={answers.birthDate}
        error={errors.birthDate}
        onChange={(birthDate) => update({ birthDate })}
      />
      <fieldset data-field="educationLevel" className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-medium text-ink">Jenjang sekarang</legend>
        {EDUCATION_LEVELS.map((l) => (
          <RadioCard
            key={l.value}
            name="educationLevel"
            value={l.value}
            title={l.label}
            description={l.hint}
            checked={answers.educationLevel === l.value}
            onChange={() => update({ educationLevel: l.value })}
            aria-invalid={errors.educationLevel ? true : undefined}
            aria-describedby={errors.educationLevel ? levelErrorId : undefined}
          />
        ))}
        <FieldError id={levelErrorId}>{errors.educationLevel}</FieldError>
      </fieldset>
      <Input
        label={level.institutionLabel}
        name="institution"
        optional
        autoComplete="organization"
        placeholder={level.institutionPlaceholder}
        hint="Membantu GlooAI menyarankan grup yang sesuai. Kamu yang memilih apakah ini tampil di profil."
        value={answers.institution}
        onChange={(e) => update({ institution: e.target.value })}
      />
    </div>
  )
}

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

type DateParts = { day: string; month: string; year: string }

function splitBirthDate(value: string): DateParts {
  const [year = '', month = '', day = ''] = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-') : []
  return { day: day ? String(Number(day)) : '', month: month ? String(Number(month)) : '', year }
}

/**
 * Tanggal lahir sebagai tiga pilihan (tanggal, bulan, tahun) seperti prototipe.
 * Hanya tampilan: nilainya tetap 'YYYY-MM-DD' (kosong selama belum lengkap), dan
 * pemeriksaannya tetap validateBirthDate.
 */
function BirthDateField({
  value,
  error,
  onChange,
}: {
  value: string
  error?: string
  onChange: (birthDate: string) => void
}) {
  const hintId = useId()
  const errorId = useId()
  const [parts, setParts] = useState(() => splitBirthDate(value))
  const [thisYear] = useState(() => Number(dayKey(Date.now()).slice(0, 4)))
  const years = Array.from({ length: 91 }, (_, i) => String(thisYear - 10 - i))
  const describedBy = [hintId, error ? errorId : null].filter(Boolean).join(' ')

  function set(part: keyof DateParts, v: string) {
    const next = { ...parts, [part]: v }
    setParts(next)
    const complete = next.day && next.month && next.year
    onChange(complete ? `${next.year}-${next.month.padStart(2, '0')}-${next.day.padStart(2, '0')}` : '')
  }

  const common = {
    labelHidden: true,
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : undefined,
    className: 'num',
  } as const

  return (
    <fieldset data-field="birthDate" className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
      <legend className="mb-1.5 p-0 text-label font-medium text-ink">Tanggal lahir</legend>
      <div className="grid grid-cols-[0.8fr_1.5fr_1fr] gap-2">
        <Select
          {...common}
          label="Tanggal"
          name="birthDate"
          autoComplete="bday-day"
          placeholder="Tgl"
          value={parts.day}
          onChange={(e) => set('day', e.target.value)}
        >
          {Array.from({ length: 31 }, (_, i) => (
            <option key={i} value={String(i + 1)}>
              {i + 1}
            </option>
          ))}
        </Select>
        <Select
          {...common}
          className=""
          label="Bulan"
          autoComplete="bday-month"
          placeholder="Bulan"
          value={parts.month}
          onChange={(e) => set('month', e.target.value)}
        >
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1)}>
              {m}
            </option>
          ))}
        </Select>
        <Select
          {...common}
          label="Tahun"
          autoComplete="bday-year"
          placeholder="Tahun"
          value={parts.year}
          onChange={(e) => set('year', e.target.value)}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </Select>
      </div>
      <p id={hintId} className="m-0 text-caption text-muted">
        Hanya untuk menentukan jenis akun. Tidak ditampilkan ke siapa pun.
      </p>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  )
}

/** Sub-langkah 2 untuk akun pelajar (16–17 tahun): email orang tua/wali. */
export function StepParent({ answers, errors, update }: StepProps) {
  return (
    <div className="flex flex-col gap-5">
      <Card variant="ticket" className="gap-2.5 shadow-soft">
        <h2 className="m-0 flex items-center gap-2 text-body font-semibold text-ink">
          <ShieldCheck aria-hidden className="size-5 shrink-0 text-teal-ink" />
          Mode akun pelajar
        </h2>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-4.5 text-small text-ink">
          {STUDENT_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </Card>
      <Input
        label="Email orang tua atau wali"
        name="parentEmail"
        type="email"
        inputMode="email"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="email.ortu@email.com"
        hint="Mereka akan menerima email berisi penjelasan GlooMeet dan tombol untuk menyetujui."
        value={answers.parentEmail}
        onChange={(e) => update({ parentEmail: e.target.value })}
        error={errors.parentEmail}
      />
    </div>
  )
}

/** Langkah 3: minat, maksimal 5. */
export function StepInterests({
  answers,
  errors,
  onToggle,
}: Omit<StepProps, 'update'> & { onToggle: (tag: string) => void }) {
  const [query, setQuery] = useState('')
  const errorId = useId()
  const picked = answers.interests
  const full = picked.length >= MAX_INTERESTS
  const matches = filterInterestTags(query)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between">
          <span className="text-label font-medium text-ink">Minat terpilih</span>
          <span className="num text-label font-medium text-muted" aria-live="polite">
            {picked.length}/{MAX_INTERESTS} dipilih
          </span>
        </div>
        {picked.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {picked.map((tag) => (
              <Chip key={tag} onRemove={() => onToggle(tag)}>
                {tag}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="m-0 text-caption text-muted">Belum ada. Pilih minimal 1, maksimal 5.</p>
        )}
        <FieldError id={errorId}>{errors.interests}</FieldError>
      </div>

      <div className="flex flex-col gap-2.5">
        <Input
          label="Cari minat"
          name="interestQuery"
          type="search"
          placeholder="Misalnya Fisika"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {matches.length > 0 ? (
          <div role="group" aria-label="Daftar minat" data-field="interests" className="flex flex-wrap gap-2">
            {matches.map((tag) => {
              const on = picked.includes(tag)
              return (
                <Chip
                  key={tag}
                  shape="tag"
                  selected={on}
                  disabled={full && !on}
                  onSelectedChange={() => onToggle(tag)}
                >
                  {tag}
                </Chip>
              )
            })}
          </div>
        ) : (
          <p className="m-0 rounded-tile bg-surface-2 p-3.5 text-small">
            Minat "<strong className="font-semibold">{query.trim()}</strong>" belum ada. Coba kata lain.
          </p>
        )}
        {full && (
          <p className="m-0 text-caption text-muted">Sudah 5 minat. Hapus satu untuk memilih yang lain.</p>
        )}
      </div>
    </div>
  )
}

/** Langkah 4: pedoman komunitas. */
export function StepGuidelines() {
  return (
    <div className="flex flex-col gap-3">
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {COMMUNITY_RULES.map((rule, i) => (
          <li key={rule.title}>
            <Card padding="sm" className="flex items-start gap-3 rounded-tile px-3.5">
              <span
                aria-hidden
                className="num flex size-7.5 shrink-0 items-center justify-center rounded-field bg-soft font-display text-label font-medium text-teal-ink"
              >
                {i + 1}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-small font-semibold text-ink">{rule.title}</span>
                <span className="text-label text-muted">{rule.body}</span>
              </span>
            </Card>
          </li>
        ))}
      </ol>
      <p className="m-0 text-caption text-muted">
        Pelanggaran bisa membuat akunmu dibatasi atau ditutup. Akun pelajar mendapat perlindungan tambahan.
      </p>
    </div>
  )
}
