/** Tag minat awal (urutan tampil), mengikuti prototipe. Maksimal 5 dipilih. */
export const INTEREST_TAGS = [
  'UTBK Saintek',
  'UTBK Soshum',
  'Matematika SMA',
  'Fisika',
  'Kimia',
  'Biologi',
  'Bahasa Inggris IELTS',
  'TOEFL',
  'Bahasa Jepang',
  'Menulis Esai',
  'Public Speaking',
  'Basis Data',
  'React Dasar',
  'JavaScript',
  'Python',
  'Desain UI',
  'Statistika',
  'Akuntansi',
  'Excel',
  'Pajak',
  'Manajemen Keuangan',
  'Persiapan CPNS',
  'Ekonomi',
  'Sejarah',
] as const

export const MAX_INTERESTS = 5

/** Tag yang cocok dengan kata kunci (tanpa membedakan huruf besar/kecil). */
export function filterInterestTags(query: string): string[] {
  const q = query.trim().toLowerCase()
  return INTEREST_TAGS.filter((tag) => !q || tag.toLowerCase().includes(q))
}
