import type { EducationLevel } from '../../types'

/** Teks layar onboarding, mengikuti prototipe. */

export const STEP_TITLES = {
  1: ['Data apa yang boleh kami pakai?', 'Atur satu per satu. Yang wajib hanya data untuk masuk ke akunmu.'],
  2: ['Kenalan dulu, yuk', 'Usia dan jenjang menentukan jenis akun serta grup yang kami sarankan.'],
  parent: ['Persetujuan orang tua/wali', 'Usiamu di bawah 18 tahun, jadi akunmu memakai mode akun pelajar.'],
  3: ['Kamu mau belajar apa?', 'Pilih sampai 5 minat. Dipakai untuk menyarankan grup dan teman belajar.'],
  4: ['Pedoman komunitas', 'Lima hal yang kita jaga bersama di setiap grup.'],
} as const

/** Persetujuan opsional (default mati). "Data akun" wajib dan selalu aktif. */
export const OPTIONAL_CONSENTS = [
  {
    key: 'interests',
    label: 'Minat dan jenjang',
    description: 'Untuk saran grup dan teman belajar yang cocok.',
  },
  {
    key: 'activity',
    label: 'Aktivitas belajar',
    description: 'Riwayat sesi untuk dashboard dan afinitas.',
  },
  {
    key: 'aiProcessing',
    label: 'GlooAI di grup',
    description: 'GlooAI membaca pesan grup hanya saat dipanggil dengan @GlooAI.',
  },
  {
    key: 'notifications',
    label: 'Notifikasi',
    description: 'Pengingat sesi dan pesan baru.',
  },
] as const

export const ACCOUNT_CONSENT = {
  label: 'Data akun',
  description: 'Email dan tanggal lahir, untuk masuk dan menentukan jenis akun.',
}

export const EDUCATION_LEVELS: {
  value: EducationLevel
  label: string
  hint: string
  institutionLabel: string
  institutionPlaceholder: string
}[] = [
  {
    value: 'sma_smk',
    label: 'SMA/SMK',
    hint: 'Atau sederajat',
    institutionLabel: 'Nama sekolah',
    institutionPlaceholder: 'Contoh: SMA Harapan Bangsa',
  },
  {
    value: 'university',
    label: 'Kuliah',
    hint: 'D3, S1, atau lebih tinggi',
    institutionLabel: 'Nama kampus',
    institutionPlaceholder: 'Contoh: Politeknik Nusantara',
  },
  {
    value: 'general',
    label: 'Umum/Bekerja',
    hint: 'Belajar untuk kerja atau pengembangan diri',
    institutionLabel: 'Tempat kerja atau komunitas',
    institutionPlaceholder: 'Contoh: Komunitas Belajar Akuntansi',
  },
]

export const STUDENT_RULES = [
  'Kamu tetap bisa gabung grup belajar dan ikut sesi.',
  'Tidak ada chat pribadi atau sesi berdua dengan akun dewasa.',
  'Profilmu hanya terlihat oleh sesama pelajar dan anggota grup yang sama.',
  'Saat usiamu 18 tahun, akun berubah jadi akun biasa.',
]

export const COMMUNITY_RULES = [
  { title: 'Hormati semua anggota', body: 'Kritik idenya, bukan orangnya. Semua jenjang dan usia setara di sini.' },
  { title: 'Fokus belajar', body: 'Promosi, jualan, dan spam tidak diizinkan di grup maupun chat.' },
  { title: 'Jaga data pribadi', body: 'Jangan minta atau menyebar nomor HP, alamat, atau foto orang lain.' },
  { title: 'Lindungi akun pelajar', body: 'Akun dewasa tidak boleh mengajak akun pelajar bicara di luar grup.' },
  { title: 'Laporkan yang tidak beres', body: 'Pakai Blok dan Laporkan. Tim kami meninjau laporan dalam 24 jam.' },
]
