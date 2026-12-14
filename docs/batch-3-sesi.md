# Batch 3 · Fondasi data sesi

PR ke `Madd` ini menambahkan service sesi dan kehadiran, hook realtime, aturan murni,
serta data lokal. Commit `shared:` mengubah tipe Session dan Attendance serta menambahkan
referensi Firestore. Tidak ada perubahan layar, route, rules, maupun implementasi Calendar.
Belum ada perbedaan visual untuk dibandingkan dengan prototipe.

## Batch 4 dan integrasi grup

Contoh pemakaian di klien setelah pengguna menyetujui kartu GlooAI.
Gunakan `startAt` bertipe Timestamp dan rentang `from` sampai sebelum `to`.

```ts
import {
  createSession, listSessionsForAgent, useUpcomingSessions,
  registerConfirmationExtension,
} from './features/sessions'

const parent = { kind: 'group', id: 'contoh' } as const
const agenda = await listSessionsForAgent(parent, { from, to })
const sessionId = await createSession({
  parent, title: 'Latihan Aljabar', startAt, durationMinutes: 60,
  minParticipants: 2, maxParticipants: 6, postToChat: true,
})
```

`agenda` berisi id, title, startAt, endAt, goingCount, minParticipants dan
maxParticipants, tanpa sesi yang dibatalkan. Gunakan `kind: 'chat'` dan kapasitas
dua untuk sesi pribadi. Saat validasi gagal, error memiliki properti `errors` per field.
API ini memakai Firebase klien. Untuk Vercel Functions gunakan adapter server tersendiri.

Di dalam komponen Detail Grup atau header chat, panggil
`const { data, loading, error } = useUpcomingSessions(parent)`.
Sesi terdekat ada di `data?.[0]`. Untuk Jadwal gunakan `useMySessions({ from, to })`.
Hook Jadwal juga mengembalikan sesi batal agar statusnya bisa ditampilkan.

## Batch 6

```ts
const unregister = registerConfirmationExtension((batch, session, confirmedUids, viewerUid) => {
  // Tambahkan operasi afinitas yang idempoten setelah memeriksa pasangan sah.
  // Hanya confirmAttendance yang memanggil batch.commit().
})
```

Daftarkan satu kali dan panggil `unregister()` saat melepas integrasi.
Extension ini hanya berjalan pada Firestore. Jika gagal, batch tidak di-commit.
`confirmedUids` adalah peserta yang dikonfirmasi oleh pemilik dokumen.
Gunakan `computeAttendanceResult(session, attendances)` untuk menghitung validitas,
bukan nilai `isValid` dari klien. Kehadiran manual tidak membentuk pasangan.
Sesi pribadi memerlukan konfirmasi dua arah. Pastikan konfirmasi yang dikirim
ulang tidak menggandakan poin.

## Pengujian lokal

Aktifkan `VITE_USE_MOCK_DATA=true` dan `VITE_USE_MOCK_AUTH=true` saat DEV.
Grup dan chat contoh sama-sama memakai ID `contoh`. Sesi awal ada di grup,
dengan ID `contoh`, `aktif`, `konfirmasi`, `lampau`, `pekan-depan`, `penuh`, dan `batal`.
Perubahan tersimpan di memori sampai halaman dimuat ulang. Data awal relatif terhadap
waktu asli saat halaman dimuat. Parameter `?now=2026-12-17T19:10` menggeser jam
simulasi ke pukul 19.10 WIB dan jam tetap berjalan.

## TODO sebelum integrasi produksi

- Sepakati dengan B penambahan `Group.sessionCreatePolicy?: 'admins' | 'members'`
  dengan default `admins`. Tipe Group tetap utuh. Ganti kontrak lokal untuk
  `sanctioned` dan izin grup dengan aturan Batch 2 ketika tersedia.
- Hubungkan slot Detail Grup, header chat, izin Pengaturan Grup dan renderer
  pesan sesi bersama B. Sinkronkan mock anggota dan grup.
- Tinjau rules untuk `sessions/{id}`, attendance, chat, pesan grup, pembaruan
  lastActivityAt dan akses nama peserta lintas mode akun. Rules sekarang hanya
  mengenali sesi di bawah grup. Uji dengan emulator sebelum deploy.
- Siapkan indeks sesi untuk `goingUids ARRAY_CONTAINS + startAt ASC` dan
  `parent.kind ASC + parent.id ASC + startAt ASC`. Periksa apakah ada dokumen
  lama yang perlu migrasi dari map RSVP.
- Integrasi Calendar berikutnya perlu memakai Admin SDK di server untuk
  `googleTokens/{uid}`. Jangan mengirim token ke klien.
