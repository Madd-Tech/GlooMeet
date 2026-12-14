# Uji integrasi Batch 1 (auth, onboarding, rules users) dengan Batch 2 (grup, chat)

Checklist ini dijalankan berdua setelah branch Batch 2 digabung ke `Madd`, **sebelum** `firestore.rules` di-deploy. Centang setiap baris; catat yang gagal beserta langkah dan akun yang dipakai.

## 0. Persiapan

- [ ] `.env.local`: `VITE_USE_MOCK_AUTH` kosong atau dihapus, begitu juga `VITE_MOCK_USER` dan `VITE_MOCK_STATUS`. Restart `npm run dev`.
- [ ] Badge "Mode dummy" **tidak** tampil.
- [ ] `npm run check` lolos.
- [ ] `npm run test:rules` lolos. Butuh Java; run pertama mengunduh emulator.
- [ ] Rules yang akan dipakai sudah digabung: blok `users` dari Batch 1 + blok grup/chat dari B di **satu** `firestore.rules`.
- [ ] Rules di-deploy ke project uji, atau Firestore Emulator dipakai untuk uji ini. Jangan deploy ke produksi sebelum B ikut review.

## 1. Siapkan akun uji sungguhan

Pakai email yang bisa kamu buka. Jangan pakai data pribadi orang lain.

- [ ] **Akun dewasa**: daftar, verifikasi email, lalu onboarding dengan tanggal lahir usia ≥ 18.
  - Di Firestore, `users/{uid}` berisi `accountMode: 'adult'`, tanpa `parentEmail`.
- [ ] **Akun pelajar**: daftar, verifikasi email, lalu onboarding dengan tanggal lahir usia 16–17 dan email orang tua/wali yang berbeda.
  - `users/{uid}` berisi `accountMode: 'student'`, `parentEmail`, dan `parentConsentStatus: 'pending'`.
- [ ] **Akun belum verifikasi**: daftar, **jangan** klik link verifikasi. Layar berhenti di Cek Email.
- [ ] **Akun di bawah 16**: onboarding dengan usia 15, lalu "Kembali ke halaman Masuk".
  - Akun Auth terhapus dan tidak ada `users/{uid}`.

## 2. Akun dewasa

- [ ] Login → Beranda (`/jadwal`).
- [ ] **Jelajah Grup** (`/grup`) menampilkan grup publik. Grup khusus pelajar tidak bisa diikuti.
- [ ] **Detail Grup** (`/grup/:grupId`) untuk grup publik dan grup yang sudah diikuti tampil benar.
- [ ] **Chat Grup** (`/grup/:grupId/chat`) bisa membaca dan mengirim pesan di grup yang diikuti.
- [ ] Nama dan avatar anggota **dewasa** tampil.
- [ ] Nama anggota **pelajar** di grup campuran: lihat catatan B-1. Dengan rules sekarang, profil pelajar tidak terbaca oleh akun dewasa.
- [ ] Tidak ada tombol **Chat pribadi** atau **Sesi berdua** ke akun pelajar (`canDirectMessage`, `canOneOnOneSession`).
- [ ] Pencarian orang tidak menampilkan akun pelajar (`canSeeInPeopleSearch`).

## 3. Akun pelajar

- [ ] Login → Beranda.
- [ ] Jelajah Grup, Detail Grup, dan Chat Grup tampil benar, termasuk grup khusus pelajar.
- [ ] Bisa bergabung ke grup khusus pelajar. Lihat catatan B-2: `isPelajar()` saat ini selalu `false`.
- [ ] Tidak bisa mengirim **usulan ketemuan**. Usulan dari akun dewasa tidak tampil (`canSeeMeetupProposal`). Lihat catatan B-2.
- [ ] Tidak ada chat pribadi atau sesi berdua ke akun dewasa.
- [ ] Pencarian orang hanya menampilkan sesama pelajar.

## 4. Akun belum verifikasi (mode terbatas)

- [ ] Setelah login, layar berpindah ke Cek Email.
- [ ] "Lihat grup publik dulu" membuka `/grup`. Hanya grup **publik** yang tampil.
- [ ] Detail grup publik bisa dibuka, **hanya baca**: tombol gabung, chat, dan buat sesi tersembunyi (`useIsLimitedMode()`).
- [ ] Detail grup privat tidak tampil isinya.
- [ ] Membuka `/grup/:grupId/chat`, `/pesan`, atau `/jadwal` langsung kembali ke Cek Email.
- [ ] Setelah verifikasi → "Sudah verifikasi" → Onboarding → Beranda.

## 5. Rules users (di emulator atau project uji)

Selain `npm run test:rules`, cek manual lewat aplikasi atau console:

- [ ] Mengubah `accountMode` atau `birthDate` sendiri ditolak.
- [ ] Mengubah `displayName`, `interests` (≤ 5), dan `privacy` diizinkan.
- [ ] Menghapus `users/{uid}` dari client ditolak.
- [ ] Fitur B yang membaca `users` milik orang lain tetap jalan. Query `list` harus memfilter `accountMode`, atau hanya mengambil profil dewasa.

## Catatan untuk disepakati dengan B

- **B-1. Profil pelajar di grup campuran.** Akun dewasa belum bisa membaca profil pelajar walaupun satu grup, karena rules tidak bisa mencari grup bersama tanpa id grup. Pilihan:
  - (a) `groupIds` di profil yang ditulis server;
  - (b) koleksi profil publik terpisah, yang sekaligus menutup kebocoran `birthDate`, `parentEmail`, dan `consents` (dokumen `users` lengkap saat ini terbaca oleh sesama mode).
- **B-2. Nama field di rules B tidak sama dengan `src/types`.** Rules B memakai:
  - `users.tipeAkun == 'pelajar'`, padahal tipe memakai `accountMode == 'student'`. Akibatnya `isPelajar()` selalu `false`: pelajar tidak bisa bergabung ke grup khusus pelajar, dan **bisa** mengirim usulan ketemuan.
  - Fungsi `userIsStudent(me())` sudah tersedia untuk menggantikannya.
  - Di grup: `publik`, `adminUid`, `hanyaPelajar`, padahal tipe memakai `visibility`, `ownerId`, `studentOnly`.
  - Di pesan: `jenis: 'usulan'`, perlu dicocokkan dengan tipe `Message`.
- **B-3. Path yang berbeda dari `src/lib/firestore/paths.ts`.**
  - Notifikasi: rules `notifications/{uid}/items`, paths `users/{uid}/notifications`.
  - Sesi: rules `groups/{g}/sessions`, paths `sessions` di tingkat atas.
  - Subkoleksi `users/{uid}/lessonProgress` dan `users/{uid}/notifications` belum punya rules, jadi ditolak.
- **B-4.** Field server di profil (`embedding`, `statistik`) tetap terkunci dari client. Kalau B menulisnya dari client, perlu dibahas; sebaiknya lewat Admin SDK.
- **B-5. Deploy.** `firebase.json` hanya berisi konfigurasi emulator dan path rules. Deploy dilakukan bersama setelah review.
