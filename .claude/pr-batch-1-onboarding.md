# Batch 1 (bagian 3): Onboarding

Branch `batch-1-onboarding`, dibuat dari `Madd`, dan PR ini menargetkan `Madd`.

Fokusnya fungsi dan keadaan layar. Tampilan memakai komponen `ui` dan token; penyesuaian visual detail menyusul.

## Yang dibuat

**Layar `/onboarding`**: satu route dengan 4 langkah, header "Langkah n dari 4", dan bilah kemajuan.
- Langkah hanya disimpan di state, tidak di URL. Saat dipulihkan dari sessionStorage, langkah dibatasi oleh `maxReachableStep()`, jadi tidak bisa dilompati.
- Jawaban disimpan di sessionStorage per uid (dibungkus try/catch), sehingga refresh di langkah mana pun tidak menghilangkannya.
- Saat pindah langkah, fokus pindah ke judul langkah. Kalau "Lanjut" gagal, fokus pindah ke isian pertama yang salah. Enter di field mana pun menekan "Lanjut".

**Langkah 1: Persetujuan data**
- "Data akun" wajib, ditandai badge "Wajib".
- Empat persetujuan opsional dengan `Switch`, semuanya default mati: Minat dan jenjang, Aktivitas belajar, GlooAI di grup, dan Notifikasi.

**Langkah 2: Data diri**
- Isian: nama panggilan, tanggal lahir (`Input type="date"`), jenjang (Chip pilihan tunggal), dan institusi (opsional).
- Label institusi berubah mengikuti jenjang: Nama sekolah, Nama kampus, atau Tempat kerja.
- Saat "Lanjut", usia dihitung dengan `accountModeFromAge()`:
  - **Di bawah 16**: muncul layar penolakan.
    - "Kembali ke halaman Masuk" menghapus akun Firebase Auth lewat `deleteUser`. Kalau gagal karena perlu login ulang, cukup logout dan ada TODO di kode.
    - "Ubah tanggal lahir" kembali ke isian.
    - Dokumen `users` tidak pernah dibuat.
  - **16–17 tahun**: sub-langkah orang tua/wali dengan aturan akun pelajar dan email orang tua/wali. Email ini harus valid dan berbeda dari email akun.
  - **18 tahun ke atas**: langsung ke langkah 3.

**Langkah 3: Minat**
- 24 tag di `src/features/onboarding/interestTags.ts`, dengan kolom cari.
- Ada penghitung "n/5 dipilih", dan tag terpilih bisa dihapus.
- Setelah 5 tag terpilih, tag lain nonaktif dengan keterangan. Minimal 1 tag untuk lanjut.

**Langkah 4: Pedoman komunitas**: 5 poin, lalu tombol "Saya setuju".

**Simpan**
- `createUserProfile` mengisi:
  - Semua jawaban.
  - `accountMode` dari perhitungan usia.
  - `onboardingCompleted: true`, `emailVerified` dari `firebaseUser`, dan `googleConnected: false`.
  - `privacy: { discoverable: true, visibleStats: ['totalSessions', 'weeklyStreak'] }`.
  - Persetujuan `terms` + `privacy` + empat pilihan opsional, masing-masing dengan `updatedAt: serverTimestamp()`.
- Untuk akun pelajar: `parentEmail` diisi dan `parentConsentStatus: 'pending'`.
- Setelah tersimpan, guard mengalihkan ke tujuan asal. Kalau tidak ada tujuan asal, ke **`/jadwal?tur=1`**, mengikuti prototipe yang menuju Tur. Data onboarding di sessionStorage dihapus.
- Kalau simpan gagal, muncul pesan dan tombol "Coba lagi"; jawaban tidak hilang. Kalau ternyata profil sudah ada dari percobaan sebelumnya, hasilnya dianggap berhasil.

**Logika** (`src/features/onboarding/`, diuji Vitest): `onboardingState.ts` berisi validasi, `goNext`, `goBack`, `maxReachableStep`, `sanitizeState`, `parseSavedState`, `buildNewProfile`, dan `saveErrorMessage`. Ada juga `onboardingStorage.ts` dan `useOnboarding.ts`.

## Perubahan bersama dan perubahan API (B, tolong dicek)

- **`shared:` `src/types/user.ts`**
  - `ConsentType` ditambah `interests`, `activity`, dan `notifications`, mengikuti persetujuan data di prototipe. `calendarAccess` dan `analytics` tetap ada.
  - JSDoc `accountMode` dan `parentConsentStatus` diubah: **klien boleh menulis keduanya sekali saat membuat profil**, setelah itu hanya server.
- **`shared:` komponen `Switch`** di `src/components/ui` (`role="switch"`, label dan penjelasan terlihat, tinggi 44 px). Ditambahkan ke `/dev/ui` dan CLAUDE.md.
- **`createUserProfile(uid, data, ownEmail?)`**
  - `consents` sekarang berupa `{ [jenis]: boolean }`, dan waktu persetujuan diisi `serverTimestamp()`.
  - Sebelum menulis, data diperiksa `newProfileProblems()`: usia minimal 16 dan cocok dengan `accountMode`, akun pelajar wajib punya `parentEmail` yang berbeda + status `pending`, akun dewasa tanpa data orang tua, dan `terms`/`privacy` wajib.
  - Kalau profil sudah ada, dilempar `ProfileExistsError`.
- **`deleteCurrentUser()`** baru di `authActions.ts`.
- **Mode dummy**: `VITE_MOCK_STATUS=needsOnboarding` membuka Onboarding sebagai user contoh.
  - Simpan **tidak menulis ke Firestore**; yang muncul pesan "Mode dummy…" dan tombol "Coba lagi".
  - "Kembali ke halaman Masuk" di mode ini hanya logout.

## Perbedaan dari prompt dan prototipe

| Bagian | Prompt | Prototipe | Dibuat |
|---|---|---|---|
| Item wajib langkah 1 | toggle aktif yang dikunci | badge "Wajib" | badge "Wajib" (prototipe) |
| Tanggal lahir | input date | 3 select | **input date**; 3 select di tahap visual bersama komponen `Select` |
| Jenjang | pilihan tunggal | kartu radio | Chip pilihan tunggal; kartu radio di tahap visual |
| Nama | tidak disebut | tidak ada | **Ditambah "Nama panggilan" (wajib)**, karena `displayName` wajib di `UserProfile` dan akun email tidak punya nama. Kalau memakai potongan email, bagian depan email user ikut terlihat orang lain. |
| Penolakan | tutup lalu hapus akun | "Kembali ke halaman Masuk" + "Ubah" | keduanya: tombol menghapus akun, "Ubah" kembali ke isian |
| Sub-langkah wali | input email | input + "Kirim permintaan" + status menunggu | input email saja; pengiriman email belum ada (TODO) |
| Minat | ±20 tag | 24 tag, cari, kotak saran GlooAI | 24 tag + cari; **saran GlooAI belum** (butuh server AI) |
| Langkah 4 | checkbox + "Mulai belajar" | tombol "Saya setuju" | "Saya setuju" (prototipe) |
| Setelah selesai | Beranda | Tur | `/jadwal?tur=1` (overlay tur belum dibuat) |
| Header | `PageHeader` | ikon kembali + langkah | header khusus memakai `IconButton`, karena `PageHeader` tidak punya `onClick` untuk tombol kembali |

## Verifikasi

- `npm run check` lolos: typecheck, lint, **100 tes**, dan build.
- Dicek di browser dengan mode dummy (`VITE_MOCK_STATUS=needsOnboarding`, user pelajar), mode gelap dan terang:
  - Langkah 1: sakelar berubah dan namanya terbaca (`aria-labelledby`).
  - Langkah 2: "Lanjut" kosong memunculkan 3 error dan fokus pindah ke Nama.
    - Usia 15 menampilkan layar penolakan, yang tetap muncul setelah refresh. "Ubah" kembali ke isian dengan jawaban utuh.
    - Usia 17 membuka sub-langkah wali. Email sama dengan email akun ditolak; error hilang begitu email diganti.
  - Langkah 3: memilih 5 tag menampilkan "5/5 dipilih", 19 tag lain nonaktif, dan keterangannya muncul.
  - Refresh di langkah 3 dan 4 tetap di langkah yang sama dengan jawaban utuh.
  - Langkah 4: "Saya setuju" menampilkan error mode dummy + "Coba lagi", dengan tujuan `/jadwal?tur=1`.
  - Tombol kembali dari langkah 3 membawa pelajar ke sub-langkah wali.
- **Belum diuji:** simpan sungguhan ke Firestore dan penghapusan akun Auth. Keduanya butuh akun asli (lihat di bawah).

## Langkah uji manual (akun email sungguhan)

Pastikan `VITE_USE_MOCK_AUTH` kosong, dan **security rules mengizinkan pemilik akun yang sudah terverifikasi membuat `users/{uid}`**.

1. **Usia 15**
   - Daftar dengan email baru, verifikasi, lalu sampai di Onboarding.
   - Isi tanggal lahir yang membuat usia 15, lalu tekan "Lanjut". Layar penolakan muncul.
   - Tekan "Kembali ke halaman Masuk". Harus pindah ke `/masuk`.
   - Cek Firebase Console:
     - Akun di **Authentication** sudah terhapus.
     - **Firestore** tidak punya `users/{uid}`.
   - Kalau akun Auth masih ada, lihat console browser: kemungkinan `requires-recent-login` (lihat TODO).
2. **Usia 17**
   - Isi tanggal lahir usia 17. Sub-langkah wali muncul.
   - Isi email orang tua (coba dulu email sendiri: harus ditolak), pilih minat, lalu tekan "Saya setuju".
   - Harus pindah ke `/jadwal?tur=1`.
   - Di Firestore, `users/{uid}` harus berisi `accountMode: 'student'`, `parentEmail`, `parentConsentStatus: 'pending'`, dan `onboardingCompleted: true`.
3. **Usia 20**
   - Langsung dari data diri ke Minat, lalu simpan.
   - `users/{uid}` harus berisi `accountMode: 'adult'`, tanpa `parentEmail` dan `parentConsentStatus`.
4. **Refresh**: di tengah onboarding (mis. di langkah 3), refresh halaman. Langkah dan jawaban harus tetap.
5. **Coba lagi**: matikan jaringan di DevTools lalu tekan "Saya setuju". Harus muncul pesan dan "Coba lagi". Nyalakan jaringan, tekan "Coba lagi", dan profil tersimpan.

## TODO

- [ ] **Security rules `users/{uid}` (bersama B)**:
  - create hanya oleh pemilik dengan `email_verified`;
  - `accountMode` cocok dengan usia dari `birthDate`;
  - `parentConsentStatus` hanya `'pending'` saat create;
  - klien tidak bisa mengubah `accountMode`, `parentConsentStatus`, `birthDate`, dan `createdAt` setelahnya.
- [ ] **Email persetujuan orang tua/wali** lewat Vercel Function, dibahas dengan B. TODO ada di `buildNewProfile` (`onboardingState.ts`).
- [ ] **Penolakan + `requires-recent-login`**: minta login ulang lalu hapus akun. Sekarang cukup logout (TODO di `useOnboarding.ts`).
- [ ] Kotak saran tag dari GlooAI (butuh endpoint AI).
- [ ] Visual sesuai prototipe: 3 select tanggal lahir, kartu radio jenjang, dan kartu wali dengan motif kertas. Butuh komponen bersama `Select` dan `RadioCard`.
- [ ] Overlay tur di `/jadwal?tur=1`.
- [ ] Usia dicek ulang di server saat akun pelajar berulang tahun ke-18, supaya `accountMode` berganti otomatis.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
