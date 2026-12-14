# Batch 1 (bagian akhir): tampilan auth dan onboarding sesuai prototipe

Branch `batch-1-tampilan`, dibuat dari `Madd`. Acuan desainnya prototipe "GlooMeet — Prototipe", karena folder `docs/design/batch-1/` yang disebut di prompt tidak ada.

Hanya tampilan yang berubah. Logika auth, guard, penyimpanan data, dan validasi tidak berubah: semua tes lama tetap lulus, dan alur data diri dicek ulang di browser.

## Yang berubah

**Layar auth** (`AuthScreen` baru)
- Header berisi logo atau tombol kembali, ditambah tombol ganti tema.
- Judul besar di dalam konten. Bagian bawah menempel ke dasar layar.
- Jarak tepi 24 px. Ini mengikuti prototipe, bukan `px-4` di CLAUDE.md.

**Per layar**
- **Masuk**: ilustrasi dan teks dari prototipe.
- **Daftar**: daftar syarat password yang langsung tercentang saat diketik. Ini hanya tampilan; tesnya memastikan daftar ini sepakat dengan `validateNewPassword`.
- **Lupa Password**: ikon gembok. Setelah link terkirim, tampil layar konfirmasi terpisah: kartu kertas, tombol "Kembali ke Masuk", dan "Kirim ulang dalam m:ss".
- **Cek Email**:
  - kartu kertas di atas, dan tombol pindah ke bawah;
  - hitung mundur "Kirim ulang dalam 0:28";
  - tautan "Ganti email" dan "Keluar";
  - baris mode terbatas yang ringkas.

**Onboarding**
- **Header**: tombol tema dan bilah kemajuan setebal 5 px.
- **Perpindahan langkah**: transisi muncul dan naik 6 px, mati saat `prefers-reduced-motion`.
- **Data diri**: tanggal lahir sebagai tiga pilihan. Nilainya tetap `YYYY-MM-DD` dan validasinya sama. Jenjang memakai kartu radio dengan keterangan.
- **Sub-langkah wali**: aturan akun pelajar di kartu kertas.
- **Minat**: chip bentuk tag.
- **Pedoman**: nomor di dalam kotak.
- **Penolakan usia**: logo, kartu "16+", dan tautan "Ubah".

## Perubahan bersama (B, tolong dicek)

Masing-masing ada di commit `shared:` terpisah:
1. **`Logo`** (ui) dan **`ThemeToggle`** (layout).
2. **`Select`** (di `Input.tsx`, dengan `labelHidden` hanya untuk select di dalam kelompok berjudul terlihat) dan **`RadioCard`**.
3. **`Chip shape="tag"`** (sudut `rounded-field`), **`Button variant="link"`**, dan **tombol nonaktif yang mengikuti variannya**.
   - Varian `secondary` yang nonaktif kini tetap bergaris dengan teks muted, bukan blok abu-abu, supaya hitung mundur "Kirim ulang" sesuai prototipe.
   - Ini mengubah tampilan **semua** tombol `secondary` yang nonaktif.

Tidak ada token baru. `src/styles` tidak berubah.

**Di luar UI**:
- `VITE_MOCK_STATUS` kini juga menerima `unverified` (Cek Email) dan `signedOut` (Masuk/Daftar). Hanya berlaku di mode dummy, dan sudah diuji.
- Ilustrasi Masuk adalah aset SVG (`src/assets/ilustrasi-belajar-bareng.svg`) dengan warna tetap seperti di prototipe. Karena itu aset gambar, aturan "tanpa hex" tidak berlaku di sana.

## Perbedaan dari prototipe

Daftar lengkap dan alasannya ada di `docs/design/batch-1/hasil/README.md`. Ringkasnya:
- **Diputuskan sebelum mulai**:
  - indikator langkah tetap oranye, bukan teal;
  - judul memakai token `h1` (26 px);
  - kartu kertas di mode gelap tetap netral.
- **Butuh logika atau server**:
  - "Kirim permintaan" dan status persetujuan wali;
  - saran minat dari GlooAI;
  - banner mode terbatas di halaman B.
- **Tidak saya tulis**: masa berlaku link, karena tidak sesuai dengan Firebase.
- **Ditambah dari prototipe**:
  - tautan "Keluar" di Cek Email;
  - "Ganti email" di Lupa Password setelah link terkirim;
  - Cek Email memakai logo, bukan tombol kembali.
- **Belum**: ikon di kolom "Cari minat", karena `Input` belum punya slot ikon.

## Screenshot

`docs/design/batch-1/hasil/` berisi:
- `sebelum/` dan `sesudah/`: 12 keadaan layar, masing-masing terang dan gelap, 390×844.
- `sesudah-768/` dan `sesudah-1280/`: contoh di layar lebar.

## Verifikasi

- `npm run check` lolos: typecheck, lint, **156 tes**, dan build.
- `npm run test:rules` lolos: **19 tes**.
- Pemeriksaan otomatis di 11 keadaan layar, pada lebar 375, 390, 768, 1024, dan 1280 px, mode terang dan gelap:
  - tidak ada scroll horizontal, dan konten selalu di kolom tengah (maksimal 480 px);
  - kontras teks lolos AA;
  - fokus keyboard terlihat di semua elemen yang dilewati Tab.
- Alur data diri dicek di browser:
  - "Lanjut" saat kosong memunculkan 3 error, dan fokus pindah ke Nama;
  - tanggal yang belum lengkap memunculkan "Isi tanggal lahirmu", dan fokus pindah ke Tanggal;
  - setelah lengkap tersimpan `2009-06-01`, lalu lanjut ke sub-langkah wali;
  - refresh memulihkan ketiga pilihan tanggal dan jenjang.

**Belum dicek**: layar dengan akun asli (Firebase sungguhan) dan pembaca layar sungguhan.

## TODO

- [ ] Kotak centang `Checkbox` (Batch 0) berukuran 20 px. Labelnya ikut bisa diklik di baris setinggi 44 px, tapi kotaknya sendiri bisa dibesarkan.
- [ ] Slot ikon di `Input` (ikon cari di "Cari minat").
- [ ] Token warna kartu kertas mode gelap: cocokkan dengan prototipe atau hapus TODO di `tokens.css`.
