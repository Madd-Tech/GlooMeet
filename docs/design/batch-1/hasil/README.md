# Batch 1: tampilan auth dan onboarding, sebelum dan sesudah

Acuan desain adalah prototipe "GlooMeet — Prototipe" (layar Masuk, Daftar, Cek Email, Lupa Password, dan Onboarding, frame 390×844, terang dan gelap).

Semua screenshot diambil di mode dummy (`VITE_USE_MOCK_AUTH=true`, `VITE_MOCK_STATUS=signedOut|unverified|needsOnboarding`) dengan Chrome headless, 390×844, skala 2. Gambar memuat seluruh halaman, jadi footer Onboarding yang menempel di bawah bisa tampak di tengah pada halaman panjang. Panggilan ke Firebase Auth dicegat, jadi tidak ada email sungguhan yang terkirim.

| Layar | Sebelum | Sesudah |
|---|---|---|
| Masuk | `sebelum/masuk-*.png` | `sesudah/masuk-*.png` |
| Daftar | `sebelum/daftar-*.png` | `sesudah/daftar-*.png` |
| Lupa Password (form) | `sebelum/lupa-password-*.png` | `sesudah/lupa-password-*.png` |
| Lupa Password (terkirim) | `sebelum/lupa-password-terkirim-*.png` | `sesudah/lupa-password-terkirim-*.png` |
| Cek Email (dengan hitung mundur) | `sebelum/cek-email-*.png` | `sesudah/cek-email-*.png` |
| Onboarding 1: persetujuan | `sebelum/onboarding-1-persetujuan-*.png` | `sesudah/onboarding-1-persetujuan-*.png` |
| Onboarding 2: data diri | `sebelum/onboarding-2-data-diri-*.png` | `sesudah/onboarding-2-data-diri-*.png` |
| Onboarding 2: persetujuan wali | `sebelum/onboarding-2-wali-*.png` | `sesudah/onboarding-2-wali-*.png` |
| Onboarding 2: penolakan usia | `sebelum/onboarding-2-penolakan-*.png` | `sesudah/onboarding-2-penolakan-*.png` |
| Onboarding 3: minat (2 dan 5 terpilih) | `sebelum/onboarding-3-minat*-*.png` | `sesudah/onboarding-3-minat*-*.png` |
| Onboarding 4: pedoman | `sebelum/onboarding-4-pedoman-*.png` | `sesudah/onboarding-4-pedoman-*.png` |

`*` = `terang` atau `gelap`. Contoh layar lebar ada di `sesudah-768/` dan `sesudah-1280/`: konten tetap di kolom tengah selebar 480 px.

## Perbedaan dari prototipe yang sengaja tidak diikuti

| Bagian | Prototipe | Dibuat | Alasan |
|---|---|---|---|
| Warna segmen aktif indikator langkah | teal `#0E7C7B` / `#5CCFC4` | oranye `acc` | Teal sisa palet lama dan tidak ada di token. Diputuskan tetap oranye. |
| Ukuran judul | 23–25 px, tebal 500 | token `h1` 26 px, tebal 500 | Tidak menambah token baru. |
| "16+" di layar penolakan | 48 px | token `display` 32 px | Tidak ada token 48 px. |
| Kartu kertas di mode gelap | teal `#0B302E` | netral (token `--paper` gelap) | Sesuai palet baru; TODO di `tokens.css` tetap. |
| Tombol kembali di Cek Email | ada | logo | User belum verifikasi tidak punya halaman sebelumnya (Masuk/Daftar langsung mengalihkan ke Cek Email). |
| Tautan "Keluar" di Cek Email | tidak ada | ada, di samping "Ganti email" | Fungsi yang sudah ada; menghapusnya mengubah perilaku. |
| "Ganti email" di Lupa Password (terkirim) | tidak ada | ada | Tanpa tautan ini, salah ketik email hanya bisa diperbaiki dengan keluar dari layar. |
| Masa berlaku link ("berlaku 24 jam", "Link berlaku 30 menit") | ditulis | tidak ditulis | Tidak sesuai masa berlaku link Firebase. |
| Ikon kaca pembesar di kolom "Cari minat" | ada | tidak | `Input` belum punya slot ikon; butuh perubahan bersama. |
| Placeholder password "Minimal 8 karakter" (Masuk) | ada | tidak | Placeholder hanya untuk contoh isian, bukan aturan. |
| "Kirim permintaan" dan status "Menunggu persetujuan" (wali) | ada | tidak | Butuh pengiriman email lewat server (TODO Batch 1, bersama B). |
| Kotak "Ceritakan dengan kalimatmu / Minta saran GlooAI" (minat) | ada | tidak | Butuh server AI. |
| Banner "Mode terbatas" di daftar grup | ada | tidak | Halaman Jelajah Grup milik Batch 2. |
| Isian "Nama panggilan" | tidak ada | ada | `displayName` wajib di `UserProfile` (keputusan PR Onboarding). |
| Varian tablet dan desktop prototipe | ada | kolom tengah 480 px | Sesuai permintaan: di layar lebar konten tetap di kolom tengah. |
| Tebal teks tombol utama | 500 | 600 | Gaya `Button` bersama; tidak diubah. |

## Pemeriksaan

- Lebar 375, 390, 768, 1024, dan 1280 px, terang dan gelap, di 11 keadaan layar: tidak ada scroll horizontal, dan `main` selalu di tengah selebar maksimal 480 px.
- Kontras teks (WCAG AA, 4.5:1 untuk teks biasa): tidak ada yang kurang di kedua mode.
- Tab dari atas ke bawah di setiap layar: semua elemen yang terfokus menampilkan cincin fokus, termasuk kartu jenjang (radio di dalam label).
- Target sentuh di bawah 44 px yang tersisa ada di komponen Batch 0:
  - Kotak centang `Checkbox` berukuran 20 px. Labelnya ikut bisa diklik, di baris setinggi 44 px.
  - Tombol × di chip yang bisa dihapus berukuran 24 px, dengan area sentuh 44 px lewat pseudo-elemen.
- Transisi masuk langkah Onboarding memakai `@starting-style` (260 ms, `ease-emphasized`) dan mati lewat aturan global `prefers-reduced-motion`.
