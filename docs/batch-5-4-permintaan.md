# Batch 5.4 — Kirim permintaan chat

## Draf deskripsi PR

Dari Pesan, buka Permintaan chat lalu pilih penerima dari grup bersama. Formulir juga tersedia dari profil anggota dan menu pesan teks di chat grup. Menu ini tetap memuat aksi utas 5.2. Tidak ada perubahan pada folder fitur grup dan moderasi.

- `/pesan/permintaan/:userId?grup=:groupId` membuka sheet dengan avatar, nama, pilihan grup asal, peran penerima, alasan, sisa kuota dan masa tunggu. Peran diambil dari dokumen anggota grup. Layanan getChatRequestEligibility sekarang juga mengembalikan origins.
- `/pesan?tab=permintaan` membuka permintaan masuk sesuai tujuan notifikasi 5.1B. Rute `/pesan/permintaan` juga tersedia. Penerima bisa menerima, menolak, membuka profil, memblokir, atau melaporkan anggota yang masih terdaftar.
- `/pesan?tab=permintaan&arah=terkirim` menampilkan status Menunggu, Diterima, atau Tidak diterima. Pengirim bisa membatalkan tanpa pengembalian kuota. Penolakan tidak mengirim notifikasi.
- Layanan memeriksa kembali kelayakan dalam transaksi kirim. Kuota lima per hari mengikuti WIB. Masa tunggu tujuh hari dihitung dari waktu penolakan.

## Desain dan batasan

Mengikuti [artifact GlooMeet](https://claude.ai/artifact/LFNw32JDBV4zuogYPGhLLB#artboard-57d8e376ad9d), khususnya Sheet kirim permintaan chat dan Pesan + permintaan chat. Formulir memakai 10–120 karakter sesuai penghitung di desain. Kontrak layanan 5.1B tetap menerima 10–150 karakter. Pemilih grup hanya menampilkan grup bersama yang tersedia, sehingga akun dummy bisa memiliki satu pilihan.

Profil menampilkan identitas dari grup bersama. Halaman Pesan menampilkan akses awal ke permintaan, grup, dan percakapan. Detail chat pribadi dan tata letak lengkap Pesan masuk Batch 5.5. Aturan Firestore dan pengujian emulator menunggu 5.7, termasuk penegakan blok dua arah di server.

## Pengujian

1. Gunakan mode dummy dewasa dan buka `/pesan/permintaan/u-citra`. Periksa penolakan kontak pribadi. Kirim alasan valid, lalu batalkan dari Terkirim. Buka lagi dan pastikan kuota tersisa empat.
2. Buka Masuk, terima satu permintaan dan tolak yang lain. Periksa perubahan jumlah, status, dan tautan chat yang dibuat.
3. Di chat React, buka menu pesan Hana. Pastikan Buka utas dan Kirim permintaan chat tersedia. Periksa peran admin dan grup asal.
4. Dalam mode pelajar, bandingkan `/pesan/permintaan/u-tegar` dengan `/pesan/permintaan/u-dimas`. Hanya Tegar yang bisa menerima permintaan dari akun pelajar ini.
5. Jalankan `npm run check`. Verifikasi tampilan terang dan gelap serta navigasi keyboard.
