import {
  DESCRIPTION_MAX,
  MAX_CAPACITY,
  MIN_CAPACITY,
  NAME_MAX,
  type NewGroup,
} from '../../features/groups'
import type { EducationLevel, GroupTargetLevel, GroupVisibility } from '../../types'

export const NAME_MIN = 3
export const DEFAULT_CAPACITY = 30

/** Isian layar Buat Grup. Kapasitas disimpan sebagai teks supaya input angka bisa dikosongkan. */
export interface CreateGroupForm {
  name: string
  topic: string | null
  targetLevel: GroupTargetLevel
  description: string
  visibility: GroupVisibility
  capacity: string
  studentOnly: boolean
}

export type CreateGroupField = 'name' | 'topic' | 'description' | 'capacity'
export type CreateGroupErrors = Partial<Record<CreateGroupField, string>>

/** Urutan field di layar, untuk memfokus error pertama saat submit. */
export const FIELD_ORDER: CreateGroupField[] = ['name', 'topic', 'description', 'capacity']

/** Jenjang awal mengikuti jenjang pendidikan di profil. */
export function initialForm(educationLevel?: EducationLevel | null): CreateGroupForm {
  return {
    name: '',
    topic: null,
    targetLevel: educationLevel ?? 'university',
    description: '',
    visibility: 'public',
    capacity: String(DEFAULT_CAPACITY),
    studentOnly: false,
  }
}

function parseCapacity(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) return null
  return Number(trimmed)
}

/** Semua error yang masih ada. Kosong = boleh disimpan. */
export function validateCreateGroup(form: CreateGroupForm): CreateGroupErrors {
  const errors: CreateGroupErrors = {}
  const name = form.name.trim()
  if (name.length < NAME_MIN) errors.name = `Nama grup minimal ${NAME_MIN} huruf.`
  else if (name.length > NAME_MAX) errors.name = `Nama grup maksimal ${NAME_MAX} karakter.`

  if (!form.topic) errors.topic = 'Pilih satu topik.'

  if (form.description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Deskripsi maksimal ${DESCRIPTION_MAX} karakter.`
  }

  const capacity = parseCapacity(form.capacity)
  if (capacity === null || capacity < MIN_CAPACITY || capacity > MAX_CAPACITY) {
    errors.capacity = `Isi kapasitas antara ${MIN_CAPACITY} dan ${MAX_CAPACITY} anggota.`
  }
  return errors
}

/**
 * Data untuk `createGroup`. Panggil hanya setelah `validateCreateGroup` kosong.
 * `studentOnly` dipaksa false bila akun bukan pelajar.
 */
export function toNewGroup(form: CreateGroupForm, canStudentOnly: boolean): NewGroup {
  return {
    name: form.name.trim(),
    topic: form.topic ?? '',
    targetLevel: form.targetLevel,
    description: form.description.trim(),
    visibility: form.visibility,
    capacity: parseCapacity(form.capacity) ?? DEFAULT_CAPACITY,
    studentOnly: canStudentOnly && form.studentOnly,
  }
}
