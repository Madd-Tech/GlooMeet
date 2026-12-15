import { Timestamp } from 'firebase/firestore'
import type {
  AccountMode,
  GroupBan,
  GroupJoinRequest,
  GroupNote,
  GroupRole,
  GroupTargetLevel,
  Sanction,
  TextMessage,
} from '../../types'
import type { GroupDoc, GroupJoinRequestDoc, GroupMemberDoc, MessageDoc } from './types'

/**
 * Data contoh untuk mode dummy (VITE_USE_MOCK_DATA=true). Semua nama, grup, dan
 * isi pesan sintetis. User dummy auth (`mock-adult-rizky`, `mock-student-nabila`,
 * lihat src/features/auth/mockUsers.ts) sudah jadi anggota beberapa grup.
 *
 * Yang bisa dicoba:
 * - Rizky (dewasa): pemilik "Basis Data Kelas Malam", anggota "React Dasar Bareng" (privat),
 *   belum anggota "Statistika untuk Skripsi" (gabung) dan "IELTS Speaking Club" (minta gabung).
 * - Nabila (pelajar): anggota "Pejuang UTBK Saintek 2027", admin "React Dasar Bareng".
 * - "Kalkulus 1 Intensif" penuh, "Akuntansi Pengantar" sepi (1 anggota, lama tidak aktif).
 */

export const MOCK_ADULT_UID = 'mock-adult-rizky'
export const MOCK_STUDENT_UID = 'mock-student-nabila'

interface Person {
  uid: string
  displayName: string
  accountMode: AccountMode
}

const P = {
  rizky: { uid: MOCK_ADULT_UID, displayName: 'Rizky Pratama', accountMode: 'adult' },
  nabila: { uid: MOCK_STUDENT_UID, displayName: 'Nabila Putri', accountMode: 'student' },
  dimas: { uid: 'u-dimas', displayName: 'Dimas Saputra', accountMode: 'adult' },
  ayu: { uid: 'u-ayu', displayName: 'Ayu Lestari', accountMode: 'adult' },
  bima: { uid: 'u-bima', displayName: 'Bima Prakoso', accountMode: 'adult' },
  citra: { uid: 'u-citra', displayName: 'Citra Maharani', accountMode: 'adult' },
  fajar: { uid: 'u-fajar', displayName: 'Fajar Nugroho', accountMode: 'adult' },
  gita: { uid: 'u-gita', displayName: 'Gita Permatasari', accountMode: 'adult' },
  hana: { uid: 'u-hana', displayName: 'Hana Wulandari', accountMode: 'adult' },
  indra: { uid: 'u-indra', displayName: 'Indra Kusuma', accountMode: 'adult' },
  joko: { uid: 'u-joko', displayName: 'Joko Santoso', accountMode: 'adult' },
  kirana: { uid: 'u-kirana', displayName: 'Kirana Anjani', accountMode: 'adult' },
  laras: { uid: 'u-laras', displayName: 'Laras Ayuningtyas', accountMode: 'adult' },
  maya: { uid: 'u-maya', displayName: 'Maya Sari', accountMode: 'adult' },
  nanda: { uid: 'u-nanda', displayName: 'Nanda Firmansyah', accountMode: 'adult' },
  oki: { uid: 'u-oki', displayName: 'Oki Ramadhan', accountMode: 'adult' },
  putri: { uid: 'u-putri', displayName: 'Putri Amelia', accountMode: 'student' },
  rani: { uid: 'u-rani', displayName: 'Rani Oktaviani', accountMode: 'student' },
  sekar: { uid: 'u-sekar', displayName: 'Sekar Ayu', accountMode: 'student' },
  tegar: { uid: 'u-tegar', displayName: 'Tegar Wicaksono', accountMode: 'student' },
} satisfies Record<string, Person>

export interface MockDataset {
  notes: Record<string, GroupNote>
  groups: GroupDoc[]
  /** groupId → anggota. */
  members: Record<string, GroupMemberDoc[]>
  /** groupId → permintaan bergabung. */
  joinRequests: Record<string, GroupJoinRequestDoc[]>
  bans: Record<string, GroupBan[]>
  /** groupId → pesan, urut dari yang terlama. */
  messages: Record<string, MessageDoc[]>
  /** uid → sanksi. */
  sanctions: Record<string, Sanction>
}

type GroupSeed = Omit<GroupDoc, 'memberCount' | 'lastActivityAt' | 'createdAt'> & {
  /** Menit sejak aktivitas terakhir. */
  activeAgoMin: number
  createdAgoDays: number
  members: [Person, GroupRole][]
}

const SEEDS: GroupSeed[] = [
  {
    id: 'g-utbk-saintek',
    name: 'Pejuang UTBK Saintek 2027',
    topic: 'UTBK Saintek',
    targetLevel: 'sma_smk',
    description: 'Latihan soal TPS dan Saintek bareng tiap Selasa dan Kamis malam.',
    visibility: 'public',
    studentOnly: false,
    capacity: 30,
    ownerId: P.putri.uid,
    activeAgoMin: 3,
    createdAgoDays: 40,
    members: [
      [P.putri, 'owner'],
      [P.dimas, 'admin'],
      [P.nabila, 'member'],
      [P.rani, 'member'],
      [P.tegar, 'member'],
    ],
  },
  {
    id: 'g-basis-data',
    name: 'Basis Data Kelas Malam',
    topic: 'Basis Data',
    targetLevel: 'university',
    description: 'Bahas normalisasi, SQL, dan tugas besar basis data. Santai tapi rutin.',
    visibility: 'public',
    studentOnly: false,
    capacity: 20,
    ownerId: P.rizky.uid,
    activeAgoMin: 12,
    createdAgoDays: 25,
    members: [
      [P.rizky, 'owner'],
      [P.ayu, 'admin'],
      [P.bima, 'member'],
      [P.citra, 'member'],
      [P.fajar, 'member'],
    ],
  },
  {
    id: 'g-react-dasar',
    name: 'React Dasar Bareng',
    topic: 'React Dasar',
    targetLevel: 'mixed',
    description: 'Belajar React dari nol: komponen, state, dan hook. Grup privat, kenalan dulu ya.',
    visibility: 'private',
    studentOnly: false,
    capacity: 15,
    ownerId: P.gita.uid,
    activeAgoMin: 90,
    createdAgoDays: 18,
    members: [
      [P.gita, 'owner'],
      [P.hana, 'admin'],
      [P.rizky, 'member'],
      [P.nabila, 'admin'],
    ],
  },
  {
    id: 'g-ielts',
    name: 'IELTS Speaking Club',
    topic: 'Bahasa Inggris IELTS',
    targetLevel: 'general',
    description: 'Latihan speaking part 1–3 berpasangan. Target band 7.',
    visibility: 'private',
    studentOnly: false,
    capacity: 12,
    ownerId: P.joko.uid,
    activeAgoMin: 60 * 5,
    createdAgoDays: 30,
    members: [
      [P.joko, 'owner'],
      [P.laras, 'member'],
    ],
  },
  {
    id: 'g-biologi-pelajar',
    name: 'Biologi SMA Khusus Pelajar',
    topic: 'Biologi',
    targetLevel: 'sma_smk',
    description: 'Rangkuman bab genetika dan evolusi. Khusus akun pelajar.',
    visibility: 'public',
    studentOnly: true,
    capacity: 25,
    ownerId: P.sekar.uid,
    activeAgoMin: 45,
    createdAgoDays: 12,
    members: [
      [P.sekar, 'owner'],
      [P.rani, 'member'],
    ],
  },
  {
    id: 'g-kalkulus-penuh',
    name: 'Kalkulus 1 Intensif',
    topic: 'Kalkulus',
    targetLevel: 'university',
    description: 'Kelompok kecil persiapan UAS Kalkulus 1. Sudah penuh.',
    visibility: 'public',
    studentOnly: false,
    capacity: 4,
    ownerId: P.kirana.uid,
    activeAgoMin: 60 * 26,
    createdAgoDays: 9,
    members: [
      [P.kirana, 'owner'],
      [P.laras, 'member'],
      [P.maya, 'member'],
      [P.nanda, 'member'],
    ],
  },
  {
    id: 'g-akuntansi-sepi',
    name: 'Akuntansi Pengantar',
    topic: 'Akuntansi',
    targetLevel: 'university',
    description: 'Jurnal umum, buku besar, dan neraca saldo.',
    visibility: 'public',
    studentOnly: false,
    capacity: 30,
    ownerId: P.oki.uid,
    activeAgoMin: 60 * 24 * 20,
    createdAgoDays: 60,
    members: [[P.oki, 'owner']],
  },
  {
    id: 'g-statistika',
    name: 'Statistika untuk Skripsi',
    topic: 'Statistika',
    targetLevel: 'university',
    description: 'Uji hipotesis, regresi, dan cara baca output SPSS untuk bab 4.',
    visibility: 'public',
    studentOnly: false,
    capacity: 50,
    ownerId: P.fajar.uid,
    activeAgoMin: 60 * 3,
    createdAgoDays: 33,
    members: [
      [P.fajar, 'owner'],
      [P.maya, 'admin'],
      [P.bima, 'member'],
      [P.indra, 'member'],
    ],
  },
]

/**
 * Grup tambahan supaya Jelajah punya lebih dari satu halaman (20 per halaman) dan
 * rekomendasi untuk minat user dummy tidak kosong. Aktivitasnya lebih lama dari
 * grup utama di atas, jadi grup utama tetap di urutan awal.
 */
const FILLER: [name: string, topic: string, level: GroupTargetLevel, owner: Person][] = [
  ['Kalkulus Santai', 'Kalkulus', 'university', P.joko],
  ['Latihan Integral Mingguan', 'Kalkulus', 'university', P.laras],
  ['Statistika Dasar Bareng', 'Statistika', 'university', P.kirana],
  ['Pemrograman untuk Pemula', 'Pemrograman', 'general', P.oki],
  ['Python Malam Minggu', 'Python', 'mixed', P.hana],
  ['Excel untuk Kerja', 'Excel', 'general', P.gita],
  ['Bahasa Inggris Sehari-hari', 'Bahasa Inggris', 'mixed', P.maya],
  ['TOEFL ITP 550', 'TOEFL', 'general', P.citra],
  ['Fisika Kelas 12', 'Fisika', 'sma_smk', P.dimas],
  ['Kimia Organik Dasar', 'Kimia', 'sma_smk', P.ayu],
  ['Biologi Sel dan Genetika', 'Biologi', 'sma_smk', P.fajar],
  ['Persiapan CPNS 2027', 'Persiapan CPNS', 'general', P.indra],
  ['Desain UI dari Nol', 'Desain UI', 'mixed', P.kirana],
  ['JavaScript Modern', 'JavaScript', 'university', P.bima],
  ['Menulis Esai Beasiswa', 'Menulis Esai', 'mixed', P.laras],
  ['Pajak untuk Freelancer', 'Pajak', 'general', P.joko],
]

const FILLER_SEEDS: GroupSeed[] = FILLER.map(([name, topic, targetLevel, owner], i) => ({
  id: `g-extra-${String(i + 1).padStart(2, '0')}`,
  name,
  topic,
  targetLevel,
  description: `Grup belajar ${topic} untuk saling bantu dan latihan bersama.`,
  visibility: i % 5 === 4 ? 'private' : 'public',
  studentOnly: false,
  capacity: 20 + (i % 4) * 10,
  ownerId: owner.uid,
  activeAgoMin: 60 * 24 * (2 + i),
  createdAgoDays: 30 + i * 3,
  members: [[owner, 'owner']],
}))

/** [pengirim, teks, menit lalu] */
type Line = [Person, string, number]

const UTBK_CHAT: Line[] = [
  [P.putri, 'Halo semua! Malam ini kita bahas penalaran kuantitatif ya.', 180],
  [P.dimas, 'Siap. Aku sudah siapkan 10 soal dari paket latihan minggu lalu.', 176],
  [P.rani, 'Aku masih bingung soal barisan aritmetika bertingkat 😅', 170],
  [P.dimas, 'Nanti kita mulai dari situ. Coba cari selisih tingkat duanya dulu.', 168],
  [P.tegar, 'Izin telat 15 menit, baru pulang les.', 150],
  [P.nabila, 'Aku ikut! Boleh share link Meet-nya di sini?', 120],
  [P.putri, 'Link nanti muncul di kartu sesi, ya. Jadwalnya jam 19.30.', 118],
  [P.rani, 'Oke makasih kak', 115],
  [P.dimas, 'Soal nomor 4 tadi jawabannya 42, bukan 36. Ada yang hitung ulang?', 60],
  [P.nabila, 'Iya aku dapat 42 juga setelah dicek lagi.', 55],
  [P.tegar, 'Aku salah di langkah terakhir, lupa dikali 2.', 50],
  [P.putri, 'Besok lanjut literasi bahasa Inggris. Bawa catatan kosakata masing-masing.', 20],
  [P.rani, 'Siap!', 15],
  [P.nabila, 'Ada rekomendasi latihan reading yang singkat?', 8],
  [P.dimas, 'Coba baca satu artikel pendek per hari, lalu tulis ringkasan 3 kalimat.', 3],
]

const BASIS_DATA_CHAT: Line[] = [
  [P.ayu, 'Tugas normalisasi dikumpulkan Jumat, jangan lupa.', 300],
  [P.bima, 'Bentuk 3NF itu syaratnya tidak ada dependensi transitif kan?', 290],
  [P.rizky, 'Betul, dan harus sudah 2NF dulu.', 285],
  [P.citra, 'Contoh dependensi transitif yang gampang apa ya?', 280],
  [P.rizky, 'NIM → kode prodi → nama prodi. Nama prodi sebaiknya dipisah ke tabel prodi.', 275],
  [P.citra, 'Oh paham, makasih!', 270],
  [P.fajar, 'Ada yang sudah coba query JOIN tiga tabel di tugas 2?', 200],
  [P.bima, 'Sudah, tapi hasilnya dobel. Kayaknya kurang kondisi ON.', 195],
  [P.ayu, 'Cek apakah ada relasi many-to-many tanpa tabel penghubung.', 190],
  [P.fajar, 'Ketemu, aku join pakai kolom yang salah 🙈', 185],
  [P.rizky, 'Sesi review hari Kamis jam 20.00 ya. Fokus ke indeks dan EXPLAIN.', 120],
  [P.citra, 'Boleh sekalian bahas transaksi dan isolation level?', 100],
  [P.rizky, 'Boleh, aku tambahkan ke agenda.', 95],
  [P.bima, 'Pesan ini salah kirim, abaikan.', 40],
  [P.ayu, 'Jangan lupa isi presensi setelah sesi.', 12],
]

const minutesAgo = (now: number, min: number) => Timestamp.fromMillis(now - min * 60_000)

function chat(groupId: string, lines: Line[], now: number): MessageDoc[] {
  return lines.map(([sender, text, ago], i): TextMessage => ({
    id: `${groupId}-m${String(i + 1).padStart(2, '0')}`,
    type: 'text',
    senderId: sender.uid,
    senderDisplayName: sender.displayName,
    text,
    audience: 'all',
    createdAt: minutesAgo(now, ago),
  }))
}

/** Dataset baru setiap kali dipanggil, supaya tiap test mulai dari keadaan bersih. */
export function createMockDataset(now: number = Date.now()): MockDataset {
  const groups: GroupDoc[] = []
  const members: MockDataset['members'] = {}
  for (const { activeAgoMin, createdAgoDays, members: list, ...group } of [
    ...SEEDS,
    ...FILLER_SEEDS,
  ]) {
    const createdAt = minutesAgo(now, createdAgoDays * 24 * 60)
    groups.push({
      ...group,
      memberCount: list.length,
      lastActivityAt: minutesAgo(now, activeAgoMin),
      createdAt,
    })
    members[group.id] = list.map(([person, role], i) => ({
      id: person.uid,
      uid: person.uid,
      role,
      displayName: person.displayName,
      accountMode: person.accountMode,
      joinedAt: Timestamp.fromMillis(createdAt.toMillis() + i * 3_600_000),
    }))
  }

  const pending = (person: Person, message: string, ago: number): GroupJoinRequestDoc => ({
    id: person.uid,
    uid: person.uid,
    displayName: person.displayName,
    accountMode: person.accountMode,
    message,
    status: 'pending' satisfies GroupJoinRequest['status'],
    createdAt: minutesAgo(now, ago),
  })

  const utbk = chat('g-utbk-saintek', UTBK_CHAT, now)
  utbk[6] = { ...utbk[6], pinned: true }
  const basisData = chat('g-basis-data', BASIS_DATA_CHAT, now)
  basisData[10] = { ...basisData[10], pinned: true }
  basisData[13] = {
    ...basisData[13],
    text: '',
    deletedAt: minutesAgo(now, 39),
    deletedBy: P.ayu.uid,
  } as MessageDoc

  const history = chat(
    'g-basis-data',
    Array.from({ length: 105 }, (_, i): Line => [
      [P.ayu, P.bima, P.citra][Math.floor(i / 3) % 3],
      `Latihan SQL ${i + 1} · ${['Bagaimana hasil query kamu?', 'Aku coba pakai LEFT JOIN.', 'Nanti kita cocokkan hasilnya.'][i % 3]}`,
      4000 - i * 32,
    ]),
    now,
  ).map((m, i) => ({ ...m, id: 'arsip-' + i }))
  return {
    notes: {
      'g-basis-data': {
        text: 'Kumpulkan latihan normalisasi sebelum Jumat. Materi ada di https://firebase.google.com/docs',
        updatedAt: minutesAgo(now, 180),
        updatedBy: P.ayu.uid,
      },
    },
    groups,
    members,
    joinRequests: {
      'g-react-dasar': [pending(P.indra, 'Halo, aku lagi belajar React untuk tugas akhir.', 240)],
      'g-basis-data': [],
    },
    bans: {
      'g-basis-data': [
        {
          uid: P.nanda.uid,
          displayName: P.nanda.displayName,
          bannedBy: P.ayu.uid,
          createdAt: minutesAgo(now, 360),
        },
      ],
    },
    messages: { 'g-utbk-saintek': utbk, 'g-basis-data': [...history, ...basisData] },
    sanctions: {},
  }
}
