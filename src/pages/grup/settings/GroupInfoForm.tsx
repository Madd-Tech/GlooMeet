import { useState, type ReactNode } from 'react'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import {
  Avatar,
  Button,
  Card,
  IconButton,
  Input,
  RadioCard,
  Select,
  Switch,
  Textarea,
} from '../../../components/ui'
import {
  capacityError,
  countWords,
  NOTE_WORD_LIMIT,
  NAME_MAX,
  DESCRIPTION_MAX,
  LEVEL_FILTERS,
  LEVEL_LABEL,
  MIN_CAPACITY,
  MAX_CAPACITY,
  groupErrorMessage,
  useGroupActions,
  type GroupSettingsUpdate,
  type GroupDoc,
} from '../../../features/groups'
import { INTEREST_TAGS } from '../../../features/onboarding/interestTags'
import type { GroupTargetLevel } from '../../../types'
import { GroupNoteEditor } from './GroupNoteEditor'
import { SettingsSection } from './SettingsSection'
import { SessionPermissionsSlot } from './SessionPermissionsSlot'

type Draft = Omit<GroupSettingsUpdate, 'capacity'> & { capacity?: string; note?: string }
interface Props {
  group: GroupDoc
  role: string
  note: string
  children: ReactNode
}

export function GroupInfoForm({ group, role, note, children }: Props) {
  const { updateGroupSettings } = useGroupActions()
  const [draft, setDraft] = useState<Draft>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const { name, topic, targetLevel, description, visibility } = { ...group, ...draft }
  const text = draft.note ?? note
  const capacity = Number(draft.capacity ?? group.capacity)
  const min = Math.max(MIN_CAPACITY, group.memberCount)
  const capacityIssue = capacityError(capacity, group.memberCount)
  const nameIssue = name.trim().length < 3 ? 'Nama grup minimal 3 karakter.' : undefined
  const invalid = !!(nameIssue || capacityIssue || countWords(text) > NOTE_WORD_LIMIT)
  // Kirim hanya bidang yang diedit supaya perubahan admin lain tetap tersimpan.
  const changes: GroupSettingsUpdate = {}
  if (name !== group.name) changes.name = name
  if (topic !== group.topic) changes.topic = topic
  if (description !== group.description) changes.description = description
  if (targetLevel !== group.targetLevel) changes.targetLevel = targetLevel
  if (visibility !== group.visibility) changes.visibility = visibility
  if (capacity !== group.capacity) changes.capacity = capacity
  const dirty = Object.keys(changes).length > 0 || text !== note
  function edit(patch: Draft) {
    setError('')
    setDraft((prev) => ({ ...prev, ...patch }))
  }
  async function save() {
    if (!dirty || invalid || busy) return
    setBusy(true)
    setError('')
    try {
      await updateGroupSettings(group.id, changes, text !== note ? text : undefined)
      setDraft({})
    } catch (e) {
      setError(groupErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  function step(delta: number) {
    edit({
      capacity: String(
        Math.max(
          min,
          Math.min(MAX_CAPACITY, (Number.isFinite(capacity) ? Math.trunc(capacity) : min) + delta),
        ),
      ),
    })
  }
  return (
    <>
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <form
          className="min-w-0"
          id="group-settings"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
            <div>
              <Card className="flex items-center gap-3 bg-inkbox bg-radial-[at_95%_25%] from-acc/30 via-transparent to-transparent text-white">
                <Avatar
                  name={group.name}
                  size="lg"
                  className="[&>span]:bg-acc [&>span]:text-acc-ink"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="m-0 text-lead font-semibold wrap-anywhere">{group.name}</h2>
                  <p className="m-0 mt-1 text-caption">
                    Grup {group.visibility === 'private' ? 'privat' : 'publik'} ·{' '}
                    {group.memberCount} anggota · kamu {role}
                  </p>
                </div>
                <IconButton
                  type="button"
                  label="Ubah info grup"
                  aria-expanded={expanded}
                  aria-controls="group-info"
                  onClick={() => setExpanded(!expanded)}
                  className="text-white hover:bg-white/10"
                  icon={<ChevronDown aria-hidden className={expanded ? 'rotate-180' : ''} />}
                />
              </Card>
              <div hidden={!expanded} id="group-info" className="mt-3">
                <SettingsSection title="Info grup">
                  <Input
                    label="Nama grup"
                    value={name}
                    maxLength={NAME_MAX}
                    onChange={(e) => edit({ name: e.target.value })}
                    error={nameIssue}
                  />
                  <Textarea
                    label="Deskripsi"
                    optional
                    rows={3}
                    maxLength={DESCRIPTION_MAX}
                    value={description}
                    onChange={(e) => edit({ description: e.target.value })}
                    hint={description.length + '/' + DESCRIPTION_MAX + ' karakter'}
                  />
                  <Select
                    label="Topik"
                    value={topic}
                    onChange={(e) => edit({ topic: e.target.value })}
                    hint={
                      topic !== group.topic
                        ? 'Topik baru akan mengubah rekomendasi grup ini.'
                        : undefined
                    }
                  >
                    {[...new Set([group.topic, ...INTEREST_TAGS])].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </Select>
                  <Select
                    label="Jenjang"
                    value={targetLevel}
                    onChange={(e) => edit({ targetLevel: e.target.value as GroupTargetLevel })}
                  >
                    {LEVEL_FILTERS.map((l) => (
                      <option key={l} value={l}>
                        {LEVEL_LABEL[l]}
                      </option>
                    ))}
                  </Select>
                </SettingsSection>
              </div>
            </div>
            <GroupNoteEditor text={text} change={(note) => edit({ note })} />
            <SettingsSection title="Kapasitas">
              <div className="flex items-center justify-between gap-2">
                <IconButton
                  type="button"
                  label="Kurangi kapasitas"
                  icon={<Minus aria-hidden />}
                  className="bg-bg"
                  disabled={capacity <= min}
                  onClick={() => step(-1)}
                />
                <Input
                  label="Kapasitas anggota"
                  type="number"
                  min={min}
                  max={MAX_CAPACITY}
                  inputMode="numeric"
                  value={draft.capacity ?? group.capacity}
                  onChange={(e) => edit({ capacity: e.target.value })}
                  className="num bg-surface-2 text-center font-display text-display font-medium"
                  containerClassName="min-w-0 text-center"
                  aria-invalid={!!capacityIssue}
                  aria-describedby="capacity-help"
                />
                <IconButton
                  type="button"
                  label="Tambah kapasitas"
                  icon={<Plus aria-hidden />}
                  className="bg-bg"
                  disabled={capacity >= MAX_CAPACITY}
                  onClick={() => step(1)}
                />
              </div>
              <div aria-hidden className="h-2 overflow-hidden rounded-pill bg-track">
                <div
                  className="h-full rounded-pill bg-acc"
                  style={{
                    width: Math.min(100, (100 * group.memberCount) / Math.max(1, capacity)) + '%',
                  }}
                />
              </div>
              <p id="capacity-help" className="m-0 text-caption text-muted">
                {group.memberCount} anggota sekarang · batas 2–100
              </p>
              {capacityIssue && (
                <p role="alert" className="m-0 text-small text-err">
                  {capacityIssue}
                </p>
              )}
            </SettingsSection>
            <SettingsSection title="Akses">
              <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
                <legend className="mb-2 text-small font-medium">Siapa yang bisa bergabung</legend>
                <RadioCard
                  title="Publik"
                  description="Siapa pun bisa langsung bergabung dari Jelajah"
                  name="visibility"
                  value="public"
                  checked={visibility === 'public'}
                  onChange={() => edit({ visibility: 'public' })}
                />
                <RadioCard
                  title="Privat"
                  description="Orang mengirim permintaan, admin yang memutuskan"
                  name="visibility"
                  value="private"
                  checked={visibility === 'private'}
                  onChange={() => edit({ visibility: 'private' })}
                />
              </fieldset>
              {changes.visibility === 'public' && (
                <p role="status" className="m-0 text-small">
                  Permintaan yang masih menunggu tetap perlu kamu proses setelah grup menjadi
                  publik.
                </p>
              )}
              <Switch
                disabled
                checked={group.studentOnly}
                label="Khusus akun pelajar"
                description={
                  group.studentOnly
                    ? 'Hanya pelajar yang bisa bergabung. Pilihan ini tetap sejak grup dibuat.'
                    : 'Grup ini terbuka untuk semua jenis akun. Pilihan ini tetap sejak grup dibuat.'
                }
              />
            </SettingsSection>
          </fieldset>
        </form>
        <div className="flex min-w-0 flex-col gap-5">
          <SessionPermissionsSlot groupId={group.id} />
          {children}
        </div>
      </div>
      <div className="action-dock -mx-4 flex items-center justify-between gap-3">
        <span role="status" className={error ? 'text-small text-err' : 'text-caption text-muted'}>
          {error ||
            (busy
              ? 'Menyimpan…'
              : nameIssue ||
                (invalid
                  ? 'Periksa isian yang belum sesuai.'
                  : dirty
                    ? 'Ada perubahan yang belum disimpan.'
                    : 'Semua perubahan tersimpan.'))}
        </span>
        <Button
          type="submit"
          form="group-settings"
          size="sm"
          disabled={invalid || !dirty}
          loading={busy}
        >
          Simpan
        </Button>
      </div>
    </>
  )
}
