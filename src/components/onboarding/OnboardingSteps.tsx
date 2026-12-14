import { useId, useState } from 'react'
import { Info, ShieldCheck } from 'lucide-react'
import { dayKey } from '../../lib/date'
import { Card, Chip, Input, Switch } from '../ui'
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
          <Card padding="sm" className="flex min-h-11 items-center gap-3 px-4">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-body font-medium text-ink">{ACCOUNT_CONSENT.label}</span>
              <span className="text-caption text-muted">{ACCOUNT_CONSENT.description}</span>
            </div>
            <Chip>Wajib</Chip>
          </Card>
        </li>
        {OPTIONAL_CONSENTS.map((c) => (
          <li key={c.key}>
            <Card padding="sm" className="px-4">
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
  const levelLabelId = useId()
  const levelErrorId = useId()
  const [today] = useState(() => dayKey(Date.now()))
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
      <Input
        label="Tanggal lahir"
        name="birthDate"
        type="date"
        min="1900-01-01"
        max={today}
        autoComplete="bday"
        hint="Hanya untuk menentukan jenis akun. Tidak ditampilkan ke siapa pun."
        value={answers.birthDate}
        onChange={(e) => update({ birthDate: e.target.value })}
        error={errors.birthDate}
      />
      <div className="flex flex-col gap-2">
        <span id={levelLabelId} className="text-label font-medium text-ink">
          Jenjang sekarang
        </span>
        <div
          role="group"
          data-field="educationLevel"
          aria-labelledby={levelLabelId}
          aria-describedby={errors.educationLevel ? levelErrorId : undefined}
          className="flex flex-wrap gap-2"
        >
          {EDUCATION_LEVELS.map((l) => (
            <Chip
              key={l.value}
              selected={answers.educationLevel === l.value}
              onSelectedChange={() => update({ educationLevel: l.value })}
            >
              {l.label}
            </Chip>
          ))}
        </div>
        {answers.educationLevel && (
          <p className="m-0 text-caption text-muted">{level.hint}</p>
        )}
        <FieldError id={levelErrorId}>{errors.educationLevel}</FieldError>
      </div>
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

/** Sub-langkah 2 untuk akun pelajar (16–17 tahun): email orang tua/wali. */
export function StepParent({ answers, errors, update }: StepProps) {
  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-2.5">
        <h2 className="m-0 flex items-center gap-2 text-body font-semibold">
          <ShieldCheck aria-hidden className="size-5 text-acc" />
          Mode akun pelajar
        </h2>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-small">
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
                <Chip key={tag} selected={on} disabled={full && !on} onSelectedChange={() => onToggle(tag)}>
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
            <Card padding="sm" className="flex items-start gap-3 px-4">
              <span
                aria-hidden
                className="num flex size-8 shrink-0 items-center justify-center rounded-pill bg-acc text-label font-medium text-acc-ink"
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
