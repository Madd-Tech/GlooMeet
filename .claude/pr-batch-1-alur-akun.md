# Batch 1 (bagian 2): alur akun (Daftar, Cek Email, Masuk, Lupa Password)

Branch `batch-1-alur-akun`, dibuat dari `Madd`. PR ini menargetkan `Madd` karena `main` belum ada. CLAUDE.md masih menyebut `main`.

Fokusnya fungsi dan keadaan layar. Tampilan dibuat rapi dengan komponen `ui` dan token; penyesuaian visual detail menyusul di prompt terpisah.

## Yang dibuat

**Layar**
- **Daftar** (`/daftar`)
  - Field: email, password, ulangi password, dan checkbox persetujuan Syarat & Kebijakan Privasi.
  - Submit: `createUserWithEmailAndPassword` lalu `sendEmailVerification`. Setelah itu guard mengalihkan ke Cek Email.
  - **Tidak** membuat `users/{uid}`; dokumen ini dibuat di akhir Onboarding.
  - Link "Sudah punya akun? Masuk".
- **Cek Email** (`/cek-email`)
  - Email ditampilkan tersamar, mis. `a***@gmail.com`.
  - "Sudah verifikasi" memanggil `refreshUser()`. Kalau belum terverifikasi, muncul pesan "Email belum terverifikasi. Cek folder spam juga ya."
  - "Kirim ulang" punya jeda 60 detik yang tetap berjalan walau halaman di-refresh.
  - Ada keterangan mode terbatas dan tombol "Lihat grup publik dulu" ke `/grup`.
  - "Ganti email" keluar lalu ke `/daftar`; "Keluar" keluar lalu ke `/masuk`.
- **Masuk** (`/masuk`)
  - Field email dan password (dengan tombol tampil/sembunyi).
  - Tujuan setelah masuk ditentukan guard: Cek Email, Onboarding, tujuan asal, atau Beranda.
  - Link "Lupa password?" dan "Belum punya akun? Daftar".
  - Tidak ada tombol Google.
- **Lupa Password** (`/lupa-password`)
  - Setelah kirim, pesannya selalu "Kalau email itu terdaftar, link reset sudah kami kirim", terlepas dari apakah emailnya terdaftar.
  - Ada jeda 60 detik sebelum boleh kirim lagi, dan tombol "Kembali ke Masuk".
- **Syarat** (`/syarat`) dan **Privasi** (`/privasi`): placeholder yang terbuka untuk semua status. Dari Daftar, keduanya dibuka di tab baru supaya isi form tidak hilang.

**Logika** (`src/features/auth/`, diuji dengan Vitest)
- `authErrors.ts`: `authErrorMessage`, `authErrorCode`, dan `authErrorField`.
  - `wrong-password`, `user-not-found`, `invalid-credential`, dan `invalid-login-credentials` memakai satu pesan yang sama: "Email atau password salah."
- `validation.ts`:
  - Email harus berformat benar.
  - Password baru minimal 8 karakter dengan huruf dan angka.
  - Konfirmasi harus sama dengan password.
  - Persetujuan wajib dicentang.
  - Di Masuk, password cukup diisi.
- `formValidation.ts` + `useForm.ts`:
  - Error dicek saat blur dan saat submit.
  - Saat mengetik, error yang sedang tampil dihitung ulang dan hilang begitu benar, tapi error baru tidak muncul.
  - Saat submit gagal validasi, fokus pindah ke field salah pertama.
- `cooldown.ts` + `useCooldown.ts`: jeda 60 detik.
  - Disimpan di sessionStorage (dengan try/catch); kalau gagal, disimpan di memori.
  - Layar lain diberi tahu lewat event window, sehingga hitungan di Cek Email langsung ikut dari email yang dikirim saat Daftar.
- `maskEmail.ts`.
- `authActions.ts`: satu-satunya tempat yang memanggil Firebase Auth. Email dari Firebase dikirim dengan template Bahasa Indonesia (`auth.languageCode = 'id'`).

**Komponen**
- `src/components/auth/`: `AuthScreen`, `FormMessage` (live region), dan `TextLink`.

**Perubahan bersama dan perbaikan**
- **`shared:` `Checkbox` baru di `src/components/ui`.**
  - Checkbox native dengan label yang terlihat (boleh berisi tautan), plus hint dan error dengan atribut aria.
  - Tinggi baris minimal 44 px.
  - Ditambahkan ke `/dev/ui` dan CLAUDE.md.
  - **B, tolong dicek.**
- **`fix:` impor ganda `tailwindcss` di `vite.config.ts`.** Impor ini datang dari merge plugin Tailwind di `Madd` dan membuat typecheck/build gagal.
- **`useAuth()`**: perubahan tambahan, pemakaian lama tetap jalan.
  - `refreshUser()` sekarang mengembalikan `Promise<boolean>` (sudah terverifikasi atau belum).
  - `logout({ to })` bisa diberi tujuan.

## Keputusan

- **Alur Daftar**: begitu akun dibuat, status langsung menjadi `unverified` dan guard menutup layar Daftar.
  - Karena itu, pengiriman email verifikasi berjalan di `registerWithEmail`, bukan di komponen, dan tetap selesai walau layar sudah berganti.
  - Kalau email gagal terkirim, akun tetap jadi, jedanya dihapus, dan "Kirim ulang" di Cek Email langsung aktif.
- **Lupa password**: kalau server masih mengembalikan `auth/user-not-found` (project tanpa email enumeration protection), hasilnya tetap dianggap berhasil.
- **Email Firebase tanpa continue URL**: setelah klik link, user kembali sendiri ke app dan menekan "Sudah verifikasi". Dengan begitu tidak ada ketergantungan pada daftar authorized domain.
- **Tombol submit**: semuanya memakai `loading` dari `Button`, yang menonaktifkan tombol, plus penjaga `if (submitting) return`.
- **Atribut field**: `autoComplete` yang benar dipasang (`email`, `new-password`, `current-password`).

## Verifikasi

- `npm run check` lolos: typecheck, lint, 70 tes, dan build.
- Dicek di browser tanpa mengirim apa pun ke Firebase:
  - Masuk: submit kosong menampilkan error di kedua field dan fokus pindah ke Email. Error berganti saat mengetik, dan hilang begitu email benar.
  - Daftar:
    - Blur di password tanpa angka menampilkan "Password harus berisi huruf dan angka".
    - Enter di field terakhir mengirim form, dan keempat error tampil.
    - Mencentang checkbox langsung menghapus errornya.
    - Link Syarat/Privasi punya `target=_blank rel=noopener`.
  - Lupa Password: jeda tetap berjalan setelah refresh ("Kirim link reset (38 dtk)", tombol nonaktif).
  - Tidak ada error di console.
- **Belum dicek di browser**: tampilan Cek Email, karena layar ini butuh akun yang belum terverifikasi. Ikut diuji di langkah manual di bawah.

## Langkah uji manual (dengan email sungguhan)

1. `npm run dev`. Pastikan `VITE_USE_MOCK_AUTH` kosong atau bukan `true`.
2. **Daftar**: buka `/daftar`, isi email sungguhan dan password (mis. `belajar2026`), centang persetujuan, lalu tekan "Buat akun".
   - Harus pindah ke `/cek-email` dengan email tersamar.
   - "Kirim ulang" harus menghitung mundur dari 60.
3. **Refresh** halaman Cek Email: hitung mundur tetap berlanjut, tidak kembali ke 60.
4. Tekan **"Sudah verifikasi"** sebelum klik link: harus muncul "Email belum terverifikasi. Cek folder spam juga ya."
5. Buka inbox. Email verifikasi harus berbahasa Indonesia. Klik linknya.
6. Kembali ke app, tekan **"Sudah verifikasi"**: harus pindah ke **`/onboarding`**.
7. **Login dengan akun belum verifikasi**: daftar lagi dengan email kedua, tekan "Keluar" di Cek Email, lalu masuk di `/masuk` dengan akun kedua. Harus pindah ke **`/cek-email`**.
8. **Mode terbatas**: di Cek Email, tekan "Lihat grup publik dulu" (harus terbuka `/grup`), lalu buka `/pesan` (harus kembali ke `/cek-email`).
9. **Ganti email**: di Cek Email, tekan "Ganti email". Harus keluar dan pindah ke `/daftar`.
10. **Masuk dengan password salah**: harus muncul "Email atau password salah." Coba juga dengan email yang tidak terdaftar; pesannya harus sama.
11. **Lupa password**: buka `/lupa-password`, isi email akun pertama, lalu "Kirim link reset".
    - Muncul pesan konfirmasi dan tombol menghitung mundur 60 detik.
    - Email reset masuk ke inbox; buat password baru lalu masuk dengan password itu.
12. **Lupa password dengan email tidak terdaftar**: pesan konfirmasinya harus sama.
13. **Email sudah dipakai**: daftar dengan email akun pertama. Harus muncul "Email ini sudah dipakai akun lain…" di bawah field Email.
14. **Keyboard**: Tab dan Shift+Tab di setiap layar. Fokus harus terlihat, dan Enter di field terakhir mengirim form.
15. Ulangi pengecekan tampilan di **mode terang dan gelap** (bisa diganti di `/dev/ui`).

## TODO

- [ ] "Ganti email" meninggalkan akun Firebase lama yang belum terverifikasi. Alternatifnya: hapus akun (`user.delete()`) sebelum keluar.
- [ ] Isi halaman Syarat dan Privasi.
- [ ] Cek Email belum memeriksa verifikasi otomatis saat tab kembali aktif. Bisa ditambahkan dengan `visibilitychange` lalu `refreshUser()`.
- [ ] Sesuaikan visual dengan prototipe (prompt terpisah).
- [ ] Ukuran bundle masih memicu peringatan Vite > 500 kB (TODO dari PR sebelumnya).
- [ ] CLAUDE.md menyebut PR ke `main`, padahal branch default sekarang `Madd`. Perlu disepakati.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
