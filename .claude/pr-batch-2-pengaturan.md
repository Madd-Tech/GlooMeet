# Batch 2.5 — Pengaturan Grup untuk pemilik dan admin

## Ringkasan

Mengganti placeholder di `/grup/:grupId/pengaturan`. Pengaturan dapat dibuka dari Detail Grup atau Chat Grup. Anggota biasa diarahkan ke Detail Grup dengan penjelasan. Listener pengelolaan baru aktif setelah peran dikonfirmasi.

- Edit nama, deskripsi, jenjang, topik, kapasitas, dan akses. Topik baru memunculkan peringatan rekomendasi. Khusus pelajar hanya sebagai informasi.
- Simpan bidang yang berubah bersama catatan maksimal 500 kata dalam satu transaksi. Catatan berada di `groups/{id}/meta/note` dan muncul di chat. Mengosongkan catatan menghapus dokumen itu.
- Terima atau tolak permintaan. Permintaan tertunda tetap dapat diproses ketika grup menjadi publik. Terima nonaktif saat penuh dan transaksi memeriksa kapasitas kembali.
- Cari anggota, ubah peran, keluarkan anggota dengan opsi larangan, cabut larangan, dan serahkan kepemilikan dengan konfirmasi bernama. Pemilik sebelumnya otomatis menjadi admin.
- Commit `shared:` menambah `displayName` dan `photoURL` opsional di `GroupBan`. Nama tersimpan sebelum keanggotaan dihapus. Dokumen lama tanpa nama menampilkan ID akun.
- Hook `useGroupSettings` mengelompokkan listener catatan, permintaan dan larangan. Perubahan peran dan data anggota mengikuti listener keanggotaan yang sudah tersedia.

## Acuan dan perbedaan desain

Mengikuti [GlooMeet — Prototipe](https://claude.ai/artifact/LFNw32JDBV4zuogYPGhLLB#artboard-57d8e376ad9d), layar Desktop nomor 30, Pengaturan grup (admin). Kolom tetap terpusat dengan lebar maksimum 480 px di layar besar. Kartu ringkasan membuka editor Info grup. Catatan, tombol minus dan plus, indikator kapasitas, kartu akses, daftar anggota serta bilah Simpan mengikuti tata letak prototipe.

- Penghitung catatan menggunakan kata sesuai Prompt 2.5. Prototipe memperlihatkan hitungan karakter.
- Daftar anggota menampilkan peran dan tanggal bergabung. Daftar larangan ditambahkan di bawahnya.
- Izin membuat sesi hanya menyediakan `src/pages/grup/settings/SessionPermissionsSlot.tsx` untuk A di Batch 3. Link undangan privat ditunda sesuai opsi A.

## Verifikasi

`npm run check` lulus dengan 283 tes dalam 20 file, termasuk dua permintaan untuk kursi terakhir dan pengujian bergabung ulang sesudah pencabutan larangan. Vite masih memperingatkan ukuran bundel utama di atas 500 kB.

Uji browser memakai data dummy. Aktifkan `VITE_USE_MOCK_AUTH=true` dan `VITE_USE_MOCK_DATA=true`. Atur `VITE_MOCK_USER` sesuai peran. Muat ulang untuk mereset data. Mode dummy menyimpan data terpisah per tab.

1. **Pemilik** — pilih `adult` dan buka `/grup/g-basis-data/pengaturan`. Masukkan kapasitas 3 ketika anggota berjumlah 5. Periksa alasan penolakan dan tombol Simpan nonaktif. Coba catatan 501 kata. Simpan nama serta catatan valid dan periksa catatan di chat melalui navigasi aplikasi.
2. Angkat dan cabut peran admin Fajar. Keluarkan Bima dengan opsi larangan, cek daftar larangan, lalu cabut larangannya. Serahkan kepemilikan ke Citra. Pastikan Rizky sekarang admin dan tidak dapat mengeluarkan Ayu yang juga admin.
3. **Admin** — pilih `student` dan buka `/grup/g-react-dasar/pengaturan`. Nabila adalah admin kedua di data contoh. Ubah kapasitas ke 4 dan akses ke publik. Simpan dan cek permintaan Indra masih ada, dengan Terima nonaktif. Tambah kapasitas lalu terima. Ulangi dengan Tolak dan pastikan jumlah anggota tetap. Uji pencarian, Enter dan Escape.
4. **Anggota biasa** — pilih `adult` dan buka URL pengaturan React yang sama. Pastikan kembali ke Detail Grup dengan pesan pembatasan akses.
5. **Akun dilarang** — dalam data uji terpisah, keluarkan Rizky dari grup React dengan opsi larangan. Buka Detail Grup sebagai Rizky dan periksa keterangan larangan tanpa tombol bergabung. Tes service juga memverifikasi penolakan dan pemulihan setelah larangan dicabut.
6. Cek ukuran 390×844, 768×1024 dan 1280×800, tema terang dan gelap.

## Sebelum produksi dan TODO

- Pengujian layar memakai mode dummy. Firestore Rules proyek masih menggunakan sejumlah field lama. Selaraskan serta uji akses admin, jenis operasi pada anggota, permintaan, larangan, catatan dan penghitung anggota sebelum rilis. Periksa indeks permintaan berdasarkan status dan waktu. Tidak ada perubahan rules atau deploy dalam prompt ini.
- TODO penghapusan grup memerlukan proses server untuk menghapus subkoleksi.
- Jika Chat Grup belum digabung, sertakan pula ringkasan dari `.claude/pr-batch-2-chat.md` untuk Prompt 2.4.
