# Batch 5.3 — Daftar utas grup

## Draf deskripsi PR

Header chat tetap membuka sheet **Utas di grup ini**. Sheet menampilkan lima utas dengan aktivitas terbaru dan tombol **Lihat semua utas** menuju `/grup/:grupId/utas`. Kartu mengarah ke layar detail 5.2.

- Pencarian mencocokkan semua kata pada judul tanpa membedakan kapital atau urutan kata. Filter Semua, Aktif, Selesai dapat digabung dengan Saya ikuti. Parameter URL menyimpan pilihan saat kembali dari detail.
- Tanda Baru mengikuti penanda baca pribadi. Membuka daftar tidak menandai balasan sebagai sudah dibaca.
- Daftar lengkap memeriksa keanggotaan, audiens, pemblokiran, dan ketersediaan pesan induk maupun konteks. Listener pesan asal dikelompokkan per 15 ID dan dilepas saat berpindah grup. Perubahan urutan balasan saja tidak memulai ulang listener tersebut.
- Pencarian lokal mencakup seluruh indeks utas yang bisa diakses. Tampilan bertambah 20 baris setiap kali pengguna memilih **Muat lebih banyak utas**. Ini membatasi jumlah kartu di layar, bukan jumlah dokumen yang dibaca. Evaluasi biaya baca pada grup besar sebelum peluncuran.

## Acuan dan perbedaan

[Artifact GlooMeet](https://claude.ai/artifact/LFNw32JDBV4zuogYPGhLLB#artboard-57d8e376ad9d) menampilkan daftar ringkas dan detail. Halaman pencarian lengkap merupakan perluasan dari daftar ringkas dengan pola kartu yang sama. Ikon GlooAI memakai aksen oranye. Dua utas anggota tambahan di grup React hanya tersedia saat memakai data dummy.

## Uji manual

1. Dari chat React Dasar Bareng, buka tombol utas dengan Enter, lalu pilih **Lihat semua utas**. Tiga utas terlihat dalam mode dummy dewasa.
2. Pilih Aktif dengan tombol panah, aktifkan Saya ikuti, lalu ketik “react efek”. Buka hasil dan kembali. Filter bertahan dan tanda Baru hilang setelah dibaca.
3. Pilih Selesai dengan filter tersebut. Hapus pencarian dan filter dari tampilan kosong. Cari “key” dan pastikan utas selesai bisa dibaca tanpa kolom kirim.
4. Sebagai pelajar, buka `/grup/g-utbk-saintek/utas`. Periksa utas selesai dan status Diikuti.

Pengujian browser memakai data dummy dengan tema terang dan gelap. Aturan akses Firestore serta pengujian emulator untuk utas menunggu Batch 5.7.
