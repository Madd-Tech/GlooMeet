# Integrasi Batch 2 (grup, chat, moderasi) dengan Firestore sungguhan

Checklist ini dijalankan berdua (A dan B) sebelum `firestore.rules` dan `firestore.indexes.json` di-deploy. Centang setiap baris dan catat yang gagal beserta langkah dan akun yang dipakai.

Rules Batch 2 **belum di-deploy**. Deploy dilakukan setelah A ikut review.

## 0. Persiapan

- [ ] Di `.env.local`, kosongkan `VITE_USE_MOCK_AUTH` dan `VITE_USE_MOCK_DATA` (beserta `VITE_MOCK_USER`), lalu restart `npm run dev`.
- [ ] Pastikan badge "Mode dummy" tidak tampil.
- [ ] Pastikan `npm run check` dan `npm run test:rules` lolos.
- [ ] Deploy rules dan indeks ke **project uji**, bukan produksi:

  ```bash
  firebase deploy --only firestore:rules,firestore:indexes --project <project-uji>
  ```

  Pembuatan indeks butuh beberapa menit. Statusnya bisa dilihat di Firebase Console → Firestore → Indexes.
- [ ] Siapkan satu akun moderator: tambahkan dokumen `moderators/{uid}` lewat Console. Caranya ada di `docs/moderator.md`.

## 1. Akun uji sungguhan

Pakai email yang bisa kamu buka sendiri.

- [ ] **Dewasa**: daftar, verifikasi email, lalu onboarding dengan usia ≥ 18.
- [ ] **Pelajar**: daftar, verifikasi email, lalu onboarding dengan usia 16–17.
- [ ] **Belum verifikasi**: daftar, tapi jangan klik link verifikasi.

## 2. Mode terbatas (belum verifikasi)

- [ ] Jelajah Grup hanya menampilkan grup **publik non-khusus-pelajar**. Tidak ada error izin di console.
- [ ] Membuka URL grup privat atau grup khusus pelajar secara langsung menampilkan "tidak ditemukan", bukan isi grup.
- [ ] Tombol gabung, kirim pesan, dan lapor tidak tersedia.
- [ ] Chat grup tidak bisa dibaca.

## 3. Pelajar dan dewasa

- [ ] Pelajar membuat grup **khusus pelajar**: berhasil, dan pelajar jadi pemilik.
- [ ] Dewasa tidak melihat grup itu di Jelajah, dan membuka URL-nya langsung tidak menampilkan isinya.
- [ ] Pelajar kedua melihat grup itu di Jelajah dan bisa bergabung. Jumlah anggota naik 1.
- [ ] Dewasa membuat grup publik biasa. Pelajar bisa melihat dan bergabung.
- [ ] Dewasa membuat grup ke-4 di hari yang sama: ditolak dengan pesan kuota.
- [ ] Grup privat: akun lain mengirim permintaan, admin menerima, dan jumlah anggota naik 1. Admin menolak permintaan akun ketiga, lalu akun itu bisa meminta lagi.
- [ ] Admin menurunkan kapasitas di bawah jumlah anggota: ditolak.
- [ ] Anggota keluar dari grup, lalu admin mengeluarkan anggota dengan opsi larang. Akun yang dilarang tidak bisa bergabung lagi.
- [ ] Pemilik menyerahkan kepemilikan ke admin. Peran keduanya bertukar.

## 4. Chat realtime (dua akun, dua browser)

- [ ] Akun A mengirim pesan dan akun B melihatnya tanpa memuat ulang, begitu juga sebaliknya.
- [ ] Admin menyematkan pesan, lalu menghapusnya. Di kedua akun, pesan berubah jadi "Pesan dihapus admin".
- [ ] Akun B memblokir akun A, dan pesan A tersembunyi di B.
- [ ] Akun B melaporkan pesan A. Moderator melihat laporan di `/moderasi`, lalu membisukan A selama 24 jam. Kolom tulis A diganti banner, dan mencoba mengirim lewat console ditolak rules.

## 5. Moderasi

- [ ] User biasa membuka `/moderasi`: muncul 404, dan `reports` tidak bisa dibaca.
- [ ] Laporan dari akun pelajar masuk dengan prioritas tinggi.
- [ ] Laporan ke-11 di hari yang sama ditolak.

## 6. Catatan untuk A

### Struktur anggota grup

Anggota ada di `groups/{groupId}/members/{uid}`. Field-nya `uid`, `role` (`owner` | `admin` | `member`), `displayName`, `photoURL?`, `accountMode`, dan `joinedAt`. Tipenya `GroupMember` di `src/types/group.ts`, dan ref-nya `groupMember(groupId, uid)` di `paths.ts`.

Untuk rules users "dewasa boleh membaca profil pelajar yang satu grup", rules tidak bisa mencari grup bersama tanpa tahu id grupnya. Ada dua pilihan yang bisa kita sepakati:

1. Klien menyertakan `groupId` lewat path, misalnya membaca profil anggota dari `groups/{g}/members/{uid}`. Dokumen ini sudah berisi `displayName` dan `photoURL`, dan rules-nya hanya mengizinkan sesama anggota. Ini yang paling sederhana, dan sebagian besar layar grup sudah memakainya.
2. Profil publik terpisah, misalnya `publicProfiles/{uid}`, yang ditulis server.

### Hook

- `useMyGroups()` mengembalikan `{ group, member }[]`, realtime, dan diurutkan dari aktivitas terbaru. Hook ini dipakai tab Pesan dan pemilih grup di Buat Sesi. Di Firestore, hook ini memakai query collection group `members where uid == me`, dengan field override di `firestore.indexes.json` dan rules `match /{path=**}/members/{memberId}`.
- `useMyMembership(groupId)` mengembalikan `isMember`, `role`, `isAdmin`, `isOwner`, `joinRequestStatus`, dan `loading`. Untuk izin yang lebih rinci, pakai fungsi di `src/features/groups/groupRules.ts`.

### Renderer pesan baru

1. Tambahkan tipe pesan di `src/types/message.ts` lewat commit `shared:`.
2. Buat `src/features/<fitur>/chatExtensions/<nama>.ts` yang memanggil `registerMessageRenderer('<type>', Komponen)`. File di folder itu dimuat otomatis oleh `ChatGrup.tsx` (`import.meta.glob`).
3. Tambahkan cabang validasi di rules: fungsi `groupValidMessageCreate` saat ini hanya mengizinkan `text` dan `session`. Pola tipe lain bisa mengikuti `groupValidSessionMessage`. Jenis pesan yang belum diizinkan rules akan ditolak.

Kartu sesi (`type: 'session'`) sudah diizinkan dengan tiga syarat: `sessionId` menunjuk `sessions/{id}` yang ada setelah batch, `hostId` sama dengan pengirim, dan `parent` adalah grup yang sama. Mohon dicek apakah ini cocok dengan alur `sessions/firestoreRepository.ts`.

### Slot

- **Chat** (`registerChatSlot`, dari folder `chatExtensions`):
  - `headerThreads` dan `headerSession` di header chat;
  - `composerAI` dan `composerAttachment` di kolom kirim;
  - `messageActions` di menu pesan;
  - `messageFooter` di bawah gelembung pesan.
- **Detail Grup**: `src/pages/grup/components/UpcomingSessionsSlot.tsx`, untuk sesi mendatang.
- **Pengaturan Grup**: `src/pages/grup/settings/SessionPermissionsSlot.tsx`, untuk izin membuat sesi (`Group.sessionCreatePolicy?` belum ada, perlu disepakati).

### Bagian rules di luar Batch 2

Batch 2 tidak mengubah bagian berikut:

- Fungsi lama `isMember`, `isAdmin`, dan `isPelajar` di atas file rules masih membaca field prototipe (`adminUid`, `tipeAkun`) yang sudah tidak ada. Saat ini hanya dipakai blok lama `groups/{g}/utas` dan `groups/{g}/sessions`, sehingga kedua blok itu praktis tertutup untuk admin. Sesi sekarang ada di koleksi top-level `sessions`, jadi kedua blok lama mungkin bisa dihapus.
- `TODO(B)` di blok users tentang "satu grup yang sama": lihat opsi di atas.

### Rules dan indeks Batch 2

- **Penanda anggota.** Perubahan `memberCount` selalu ditulis bersama `groups/{id}/meta/memberChange` (`{ uid, at }`) di batch yang sama. Rules memakai penanda ini untuk memastikan jumlah anggota hanya berubah ±1 bersama dokumen anggotanya.
- **Soft delete.** `text` boleh dikosongkan, tapi hanya bersamaan dengan pengisian `deletedAt`.
- **Indeks** di `firestore.indexes.json`:
  - `groups`: Jelajah, rekomendasi, dan grup serupa;
  - `messages`: chat dan pin;
  - `joinRequests`;
  - `reports`: antrean moderator dan riwayat terlapor;
  - field override `members.uid` untuk collection group.

  Indeks sesi milik A bisa ditambahkan ke file yang sama.
