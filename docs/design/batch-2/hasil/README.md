# Perbandingan visual Batch 2

Acuan [GlooMeet — Prototipe](https://claude.ai/artifact/LFNw32JDBV4zuogYPGhLLB#page-01487ea111e7), halaman Mobile. Chrome, 390 × 844, akun dewasa dummy, animasi dikurangi. Kolom sebelum memakai komponen dari 3b9a6a2 dengan Poppins lokal yang sama untuk kedua versi. Jam relatif pada data contoh dapat berubah.

| Tampilan | Terang | Gelap |
| --- | --- | --- |
| buat | [sebelum](sebelum/terang/buat.png) → [sesudah](sesudah/terang/buat.png) | [sebelum](sebelum/gelap/buat.png) → [sesudah](sesudah/gelap/buat.png) |
| chat | [sebelum](sebelum/terang/chat.png) → [sesudah](sesudah/terang/chat.png) | [sebelum](sebelum/gelap/chat.png) → [sesudah](sesudah/gelap/chat.png) |
| detail | [sebelum](sebelum/terang/detail.png) → [sesudah](sesudah/terang/detail.png) | [sebelum](sebelum/gelap/detail.png) → [sesudah](sesudah/gelap/detail.png) |
| filter | [sebelum](sebelum/terang/filter.png) → [sesudah](sesudah/terang/filter.png) | [sebelum](sebelum/gelap/filter.png) → [sesudah](sesudah/gelap/filter.png) |
| jelajah | [sebelum](sebelum/terang/jelajah.png) → [sesudah](sesudah/terang/jelajah.png) | [sebelum](sebelum/gelap/jelajah.png) → [sesudah](sesudah/gelap/jelajah.png) |
| kapasitas | [sebelum](sebelum/terang/kapasitas.png) → [sesudah](sesudah/terang/kapasitas.png) | [sebelum](sebelum/gelap/kapasitas.png) → [sesudah](sesudah/gelap/kapasitas.png) |
| kosong | [sebelum](sebelum/terang/kosong.png) → [sesudah](sesudah/terang/kosong.png) | [sebelum](sebelum/gelap/kosong.png) → [sesudah](sesudah/gelap/kosong.png) |
| lapor | [sebelum](sebelum/terang/lapor.png) → [sesudah](sesudah/terang/lapor.png) | [sebelum](sebelum/gelap/lapor.png) → [sesudah](sesudah/gelap/lapor.png) |
| moderasi | [sebelum](sebelum/terang/moderasi.png) → [sesudah](sesudah/terang/moderasi.png) | [sebelum](sebelum/gelap/moderasi.png) → [sesudah](sesudah/gelap/moderasi.png) |
| pengaturan | [sebelum](sebelum/terang/pengaturan.png) → [sesudah](sesudah/terang/pengaturan.png) | [sebelum](sebelum/gelap/pengaturan.png) → [sesudah](sesudah/gelap/pengaturan.png) |
| penuh | [sebelum](sebelum/terang/penuh.png) → [sesudah](sesudah/terang/penuh.png) | [sebelum](sebelum/gelap/penuh.png) → [sesudah](sesudah/gelap/penuh.png) |
| pin | [sebelum](sebelum/terang/pin.png) → [sesudah](sesudah/terang/pin.png) | [sebelum](sebelum/gelap/pin.png) → [sesudah](sesudah/gelap/pin.png) |
| privat | [sebelum](sebelum/terang/privat.png) → [sesudah](sesudah/terang/privat.png) | [sebelum](sebelum/gelap/privat.png) → [sesudah](sesudah/gelap/privat.png) |
| sanksi-moderator | [sebelum](sebelum/terang/sanksi-moderator.png) → [sesudah](sesudah/terang/sanksi-moderator.png) | [sebelum](sebelum/gelap/sanksi-moderator.png) → [sesudah](sesudah/gelap/sanksi-moderator.png) |
| serupa | [sebelum](sebelum/terang/serupa.png) → [sesudah](sesudah/terang/serupa.png) | [sebelum](sebelum/gelap/serupa.png) → [sesudah](sesudah/gelap/serupa.png) |
| tinjau | [sebelum](sebelum/terang/tinjau.png) → [sesudah](sesudah/terang/tinjau.png) | [sebelum](sebelum/gelap/tinjau.png) → [sesudah](sesudah/gelap/tinjau.png) |

## Keputusan desain

- Jelajah mempertahankan tombol Buat grup, daftar topik lengkap, filter Topik dan Jenjang, serta gulir di dalam rekomendasi. Tidak ada data untuk filter Aktivitas. Rekomendasi tetap diberi keterangan berdasarkan minat, tanpa label AI. Kartu membuka detail sesuai alur sebelumnya.
- Buat Grup mempertahankan tombol Buat grup karena aksi bisa langsung membuat grup. Slider memakai nilai dan handler kapasitas yang sama dengan kolom angka. Tidak ada langkah formulir tambahan.
- Detail mempertahankan batas akses anggota. Layar lebar memakai susunan panel yang sudah ada. Navigasi bawah dan badge mode dummy tetap tampak di screenshot.
- Chat mempertahankan slot yang tersedia. Jumlah online, aksi AI, dan kartu sesi bergantung pada integrasi fitur terkait. Animasi CSS berlaku saat baris dipasang, termasuk riwayat yang baru dimuat.
- Pengaturan tetap menghitung kata. Sheet lapor mempertahankan tujuh alasan dan opsi blok. Statistik antrean hanya menghitung laporan yang dimuat untuk filter aktif. Waktu respons, umur akun, dan eskalasi keselamatan belum memiliki sumber data.
- Pilihan status dan tingkat sanksi mengikuti perilaku Batch 2.6. Ikon, warna, dan ukuran memakai komponen serta token proyek.

## Pemeriksaan

- Cek lebar dokumen pada 375, 390, 768 dan 1280 piksel untuk alur yang direkam. Uji otomatis kontras teks dengan axe-core pada 390 piksel dan ukuran tombol, tautan serta label radio utama. Ini belum mencakup semua posisi gulir atau seluruh kriteria WCAG.
- Menu pesan dibuka dengan Enter. Escape menutup Sheet filter dan grup serupa.
- Keadaan kuota habis, pengiriman gagal, sanksi aktif di chat, permintaan tertunda, gangguan jaringan dan email belum terverifikasi belum direkam dalam audit ini. Gambar sanksi-moderator menunjukkan pilihan tindakan moderator.
