import type { Group, GroupTargetLevel } from '../../types'

/** Label jenjang, sama dengan prototipe. */
export const LEVEL_LABEL: Record<GroupTargetLevel, string> = {
  sma_smk: 'SMA/SMK',
  university: 'Kuliah',
  general: 'Umum/Bekerja',
  mixed: 'Campuran',
}

/** Pilihan filter jenjang di Jelajah, urut seperti prototipe. */
export const LEVEL_FILTERS: readonly GroupTargetLevel[] = ['sma_smk', 'university', 'general', 'mixed']

/** Maksimal kartu di "Rekomendasi untukmu". */
export const MAX_RECOMMENDATIONS = 6

/** Grup per halaman di "Semua grup". */
export const EXPLORE_PAGE_SIZE = 20

function normalize(text: string) {
  return text.trim().toLocaleLowerCase('id')
}

/**
 * Cari di grup yang sudah dimuat (Firestore tidak punya pencarian teks).
 * Cocok bila kata kunci ada di nama atau topik grup, tanpa membedakan huruf besar/kecil.
 */
export function searchGroups<T extends Pick<Group, 'name' | 'topic'>>(groups: T[], query: string): T[] {
  const q = normalize(query)
  if (!q) return groups
  return groups.filter((g) => normalize(g.name).includes(q) || normalize(g.topic).includes(q))
}

/**
 * Kartu "Rekomendasi untukmu": grup dari service (sudah sesuai minat, visibilitas,
 * dan belum penuh, urut aktivitas terbaru) tanpa grup yang sudah diikuti, maks. 6.
 */
export function pickRecommendations<T extends { id: string }>(
  groups: T[],
  myGroupIds: ReadonlySet<string>,
  max = MAX_RECOMMENDATIONS,
): T[] {
  return groups.filter((g) => !myGroupIds.has(g.id)).slice(0, max)
}

/** "12/30 anggota". */
export function memberCountLabel(group: Pick<Group, 'memberCount' | 'capacity'>): string {
  return `${group.memberCount}/${group.capacity} anggota`
}

/** Dua huruf awal nama grup untuk ikon kartu, mis. "Basis Data Kelas Malam" → "BD". */
export function groupInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '').slice(0, 2)
  return letters.toLocaleUpperCase('id')
}
