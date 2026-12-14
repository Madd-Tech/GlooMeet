# Batch 1 (bagian 4): security rules koleksi users

Branch `batch-1-rules`, dibuat dari `Madd`. **Belum di-deploy**: deploy dilakukan setelah B ikut review.

## Yang dibuat

- **`firestore.rules`** masuk repo. Commit pertama menyalin rules dari Firebase Console apa adanya, supaya diff Batch 1 jelas.
- **Hanya blok `match /users/{uid}` dan fungsi `user*` yang diubah.** Diff menghapus 5 baris lama di blok `users`; blok grup, chat, utas, kuota, dan notifikasi tidak disentuh.
- **create**: hanya pemilik dengan `email_verified`.
  - Field hanya dari `UserProfile`, dengan `uid` sama dengan id dokumen.
  - `interests`: list berukuran 1–5.
  - `accountMode`: `'adult'` atau `'student'`, **dan cocok dengan usia dari `birthDate`** menurut tanggal WIB (minimal 16; lahir 29 Februari dihitung 1 Maret).
  - `onboardingCompleted`, `emailVerified`: `true`. `googleConnected`: `false`.
  - `createdAt` dan waktu persetujuan `terms`/`privacy` sama dengan `request.time`.
  - Akun pelajar wajib `parentEmail` (berbeda dari email akun) dan `parentConsentStatus: 'pending'`. Akun dewasa tanpa data orang tua.
- **update**: hanya pemilik. Field yang boleh diubah: `displayName`, `photoURL`, `interests` (1–5), `institution`, `privacy`, `consents` (`terms`/`privacy` tetap disetujui), `educationLevel`, `googleConnected`. Semua field lain terkunci, termasuk:
  - `birthDate`, `accountMode`, `parentConsentStatus`, `emailVerified`, `createdAt`;
  - tambahan: `parentEmail`, `onboardingCompleted`, `uid`, dan field server (`embedding`, `statistik`).
- **delete**: ditolak dari client.
- **read**:
  - Profil sendiri selalu boleh dibaca, juga sebelum dokumennya ada.
  - Profil orang lain hanya untuk pembaca yang terverifikasi dan sudah punya profil. Profil dewasa terbaca semua akun itu; profil pelajar hanya sesama pelajar.
- **`userIsStudent(uid)`** tersedia untuk blok lain.

## Uji

- `npm run test:rules`: Firestore Emulator dengan project `demo-gloomeet` (offline), **19 kasus, semua lulus**:
  - lima yang diminta: buat profil sendiri, buat profil orang lain, ubah `accountMode`, `interests` 6 tag, dan dewasa membaca pelajar di luar grup;
  - plus usia 15, mode yang tidak cocok, data orang tua, field terkunci lain, hapus dokumen, dan berbagai kasus baca.
- Pemeriksaan tambahan: tes yang sama dijalankan dengan rules lama dari Console dan **11 kasus gagal**. Jadi tes ini memang menangkap celah yang ditutup.
- `npm run check` lolos (146 tes). `test:rules` tidak dimasukkan ke `check` karena butuh Java dan emulator.
- Tooling baru (devDependency):
  - `firebase-tools` dan `@firebase/rules-unit-testing@6`, versi yang cocok dengan `firebase@13`.
  - `firebase.json`, hanya berisi konfigurasi emulator dan path rules.
  - `vitest.rules.config.ts` dan `tests/rules/users.rules.ts`.
- `npm audit`: dependency produksi 0 temuan. Ada 16 temuan dari dependency turunan `firebase-tools` (dev saja).

## Untuk B (lihat juga `docs/batch-1-integrasi.md`)

- **`isPelajar()` selalu `false`.** Fungsi itu membaca `users.tipeAkun == 'pelajar'`, sedangkan `UserProfile` memakai `accountMode == 'student'`. Akibatnya pelajar tidak bisa bergabung ke grup khusus pelajar, dan **bisa** mengirim usulan ketemuan. Usul: ganti dengan `userIsStudent(me())`. Ini tidak saya ubah karena di luar blok `users`.
- **Nama field grup** di rules (`publik`, `adminUid`, `hanyaPelajar`) berbeda dari `src/types` (`visibility`, `ownerId`, `studentOnly`). Path notifikasi dan sesi juga berbeda dari `paths.ts`.
- **Membaca profil orang lain**: query `list` ke `users` harus memfilter `accountMode`, atau hanya mengambil profil dewasa.
- **TODO bersama**:
  - Akun dewasa belum bisa membaca profil pelajar walaupun satu grup.
  - Dokumen `users` lengkap terbaca sesama mode, termasuk `birthDate`, `parentEmail`, dan `consents`.
  - Usul: koleksi profil publik terpisah, atau `groupIds` yang ditulis server.
- `docs/batch-1-integrasi.md` berisi checklist uji integrasi dengan akun dewasa, akun pelajar, dan akun belum verifikasi.

## TODO

- [ ] Review bersama B, lalu deploy rules (`firebase deploy --only firestore:rules`) setelah blok B diperbaiki.
- [ ] Pengecualian "satu grup yang sama" dan profil publik (B-1 di docs).
- [ ] Rules untuk subkoleksi `users/{uid}/notifications` dan `users/{uid}/lessonProgress`.
