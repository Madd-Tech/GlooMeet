# Batch 5.2 — Utas di chat grup

## Draf deskripsi PR

Anggota dapat membuka daftar utas dari header grup, memilih **Balas di utas** dari menu pesan, atau membuka kartu jawaban GlooAI. Balasan pertama membuat utas anggota dalam transaksi yang sama. Balasan berikutnya hanya muncul di detail utas.

Detail di `/grup/:grupId/utas/:utasId` menampilkan pesan induk, pertanyaan asal GlooAI jika ada, dan riwayat balasan. Menu menyediakan aksi mengikuti, kembali ke pesan induk, melaporkan, serta mengelola judul dan status sesuai izin. Admin dapat menghapus isi balasan setelah konfirmasi. Utas selesai tetap dapat dibaca.

## Integrasi dengan B

- ChatGrup menyediakan indeks utas untuk slot header, menu dan footer pesan. Satu listener sejak grup dibuat mencakup utas di luar halaman chat aktif. Pantau biaya baca pada grup besar.
- MessageList menggunakan kartu lebar untuk jawaban GlooAI yang sudah memiliki utas. Pesan lain tetap memakai MessageRow. Parameter `?pesan=` memusatkan fokus ke pesan induk. Pencarian otomatis dibatasi empat halaman tambahan. Untuk pesan lebih lama, gunakan **Muat pesan sebelumnya**.
- Batch 4 perlu menyimpan jawaban dan utas dalam satu batch dengan ID induk yang sama dan contextMessageId berisi ID pertanyaan. Sepakati renderer akhir agar kartu tidak tampil dua kali. Contoh pertanyaan dan jawaban hanya disisipkan di mode dummy grup React.
- Folder fitur grup dan moderasi, komponen bersama, tipe, konfigurasi dan aturan Firestore tetap utuh.

## Acuan dan perbedaan

Mengikuti [prototipe chat grup](https://claude.ai/artifact/LFNw32JDBV4zuogYPGhLLB#artboard-57d8e376ad9d) untuk kartu dengan ringkasan tiga baris, avatar, waktu, daftar ringkas dan detail. Navigasi aplikasi dan label input yang terlihat tetap mengikuti komponen proyek. Pada ruang sempit, waktu tampil tanpa kata “terakhir”. Panel inbox desktop, usulan ketemuan dan aksi AI langsung di luar cakupan 5.2.

## Cara menguji

1. Aktifkan VITE_USE_MOCK_AUTH=true, VITE_MOCK_STATUS=ready dan VITE_USE_MOCK_DATA=true saat menjalankan server dev.
2. Dengan VITE_MOCK_USER=adult, buka `/grup/g-react-dasar/chat`. Periksa daftar utas dengan Enter dan Escape. Buka kartu, lalu kembali dan pilih **Balas di utas** pada pesan teks. Kirim satu balasan dan pilih **Lihat di chat grup**. Jumlah utas bertambah dan balasan tidak muncul di chat utama.
3. Dengan VITE_MOCK_USER=student, buka `/grup/g-utbk-saintek/utas/g-utbk-saintek-m09`. Pastikan lima balasan bisa dibaca dan kolom kirim tidak tampil.
4. Jalankan `npm run check`. Pengujian Firestore nyata dan aturan akses menunggu tahap 5.7. Pencarian dan filter daftar lengkap dijadwalkan di 5.3.
