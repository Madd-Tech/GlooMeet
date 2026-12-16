# Batch 2 — tampilan grup, chat dan moderasi

Branch `batch-2-grup` menuju `Madd`.

## Perubahan

- Selaraskan kartu rekomendasi, filter, keadaan kosong, formulir bernomor dan bilah aksi grup dengan Artifact mobile.
- Rapikan header dan gelembung chat, pemisah tanggal, pin, catatan, pesan dihapus, tampilan kegagalan dan banner sanksi.
- Perbarui Pengaturan Grup, Sheet lapor, filter dan ringkasan antrean, chip prioritas dan pilihan keputusan.
- Commit bersama 58965de menambahkan SegmentedControl, Slider, Chip priority, animasi dan bilah aksi. Commit bersama 34fa1eb menyajikan Poppins Latin 400/500/600 melalui @fontsource/poppins dan memperbaiki latar bilah aksi. Perubahan pemuatan font berlaku di seluruh aplikasi.
- Commit bersama 2cb8836 memindahkan Chat Grup ke AppLayout agar navigasi tetap terlihat. Di tablet dan desktop, daftar grup mengisi ruang sebelum grup dipilih. Formulir, pengaturan, pilihan alasan laporan dan tinjauan moderator memakai dua kolom.
- Tidak mengubah transaksi, listener, aturan atau validasi. Slider menggunakan handler kapasitas yang sudah ada.

## Verifikasi dan catatan review

- npm run check lulus dengan 317 tes. npm run test:rules lulus dengan 50 tes di emulator.
- [108 screenshot ponsel, tablet dan desktop, perbedaan dari desain dan skenario tersisa](../docs/design/batch-2/hasil/README.md).
- TODO uji manual keadaan langka yang tercantum di galeri, keyboard menyeluruh dan integrasi fitur sesi serta AI bersama A.
