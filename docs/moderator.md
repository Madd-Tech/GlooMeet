# Moderasi GlooMeet

Panduan untuk tim yang mengelola moderator platform. Kode ada di `src/features/moderation/`, halaman di `/moderasi` dan `/moderasi/:laporanId`.

## Siapa moderator

Moderator adalah user yang punya dokumen `moderators/{uid}`. Tidak ada peran lain: admin dan pemilik grup bukan moderator platform. User lain yang membuka `/moderasi` melihat halaman 404 biasa.

### Menambah moderator (Firebase Console)

1. Buka **Firebase Console → Authentication → Users**, cari email orangnya, salin **User UID**.
2. Buka **Firestore Database → Data**, pilih koleksi `moderators` (buat bila belum ada).
3. **Add document** dengan **Document ID** = UID tadi. Isi field:
   - `uid` (string): UID yang sama
   - `createdAt` (timestamp): waktu sekarang
4. Simpan. Moderator baru perlu memuat ulang aplikasi; menu Moderasi di Profil langsung bisa dibuka.

Klien tidak pernah menulis `moderators`. Rules (Prompt 2.7) harus menolak semua tulis ke koleksi ini dari klien.

### Mencabut moderator

Hapus dokumen `moderators/{uid}` di Firestore Console. Efeknya langsung: `useIsModerator()` mendengarkan dokumen itu secara realtime, jadi halaman moderasi berubah jadi 404 tanpa perlu keluar akun. Keputusan yang sudah diambil tetap tercatat di laporan (`moderatorId`).

## Alur laporan

1. Pengguna melapor dari menu pesan di chat grup, menu ⋯ Detail Grup, atau daftar anggota. Bukti (grup, id pesan, cuplikan teks, nama pengirim, waktu) diisi otomatis.
2. Laporan masuk ke `reports/{id}` dengan status `open` (tab **Baru**).
3. Prioritas `high` bila pelapor atau terlapor akun pelajar, atau kategorinya "Ajakan kontak pribadi ke akun pelajar". Laporan prioritas selalu di atas dan wajib ditinjau dalam 2 jam.
4. Saat moderator membuka detail, status berubah jadi `in_review` (tab **Ditinjau**).
5. Moderator memilih tindakan. Semua tindakan dicatat di `actions` laporan (jenis, tingkat, catatan, `moderatorId`, waktu).
   - **Tolak laporan**: status `dismissed`.
   - **Hapus pesan**: soft delete; anggota melihat "Pesan ini dihapus moderator". Laporan tetap terbuka sampai moderator menolak atau memberi sanksi.
   - **Terapkan sanksi**: status `resolved`, dokumen `sanctions/{uid}` diperbarui.

Setiap pengguna bisa mengirim maksimal **10 laporan per hari** (hari WIB). Pelapor tidak pernah tahu detail sanksi, dan terlapor tidak tahu siapa pelapornya.

## Tingkat sanksi

Sistem menyarankan tingkat berikutnya dari riwayat di `sanctions/{uid}.history`: belum pernah disanksi → Peringatan, lalu naik satu tingkat setiap kali. Moderator boleh memilih tingkat lain; catatan moderator wajib diisi dan hanya terlihat oleh tim.

| Tingkat | Lama | Yang dibatasi |
| --- | --- | --- |
| Peringatan | – | Tidak ada. Pengguna melihat banner peringatan sampai menekan "Mengerti". |
| Bisu 24 jam | 24 jam | Tidak bisa mengirim pesan, bergabung ke grup, atau membuat grup. |
| Suspend 7 hari | 7 hari | Sama seperti bisu, selama 7 hari. |
| Blokir permanen | Tanpa batas | Semua aksi tulis diblokir (pesan, grup, lapor, blok, profil). Akun hanya bisa membaca. |

Pengguna yang disanksi melihat banner di Beranda dan di chat yang menjelaskan sanksinya dan kapan berakhir. Alasan yang mereka lihat adalah alasan umum per kategori ("Melanggar pedoman komunitas: spam atau promosi."), bukan catatan moderator.

Bila pengguna sedang menjalani sanksi yang lebih berat (mis. suspend) lalu diberi peringatan, sanksi yang lebih berat tetap berlaku sampai habis; peringatan hanya masuk riwayat.

### Mencabut atau mengubah sanksi

Belum ada tombol di aplikasi. Lewat Firestore Console:

- **Mengakhiri sanksi lebih cepat**: di `sanctions/{uid}`, ubah `level` jadi `warning` dan hapus field `until`. Riwayat (`history`) jangan dihapus, supaya saran tingkat berikutnya tetap benar.
- **Menghapus catatan sanksi sama sekali** (mis. salah orang): hapus dokumen `sanctions/{uid}`. Tulis alasannya di laporan terkait supaya jejaknya tetap ada.

## Blok

Blok bersifat pribadi dan satu arah: `blocks/{blockerUid}_{blockedUid}`. Pesan orang yang diblok disembunyikan di semua grup (bisa dibuka sekali ketuk), dan dia tidak diberi tahu. Daftar dan tombol "Buka blokir" tersedia lewat komponen `BlockedUsersList` (dipasang A di Pengaturan).

## Usulan rules untuk Prompt 2.7

Klien sudah menjaga aturan berikut; rules perlu menegakkannya di server.

- `moderators/{uid}`: baca hanya oleh pemiliknya (`request.auth.uid == uid`); tulis ditolak.
- `blocks/{id}`: baca, buat, dan hapus hanya bila `resource.data.blockerUid == request.auth.uid` dan `id == blockerUid + '_' + blockedUid`; `blockedUid != blockerUid`; ditolak untuk sanksi `ban`.
- `reports/{id}`:
  - **create** oleh pelapor: `reporterId == request.auth.uid`, `status == 'open'`, tanpa `decision`/`actions`/`reviewerId`, `evidence.note` ≤ 500 karakter, `reporterMode` sama dengan `users/{uid}.accountMode`, `priority` sesuai aturan (high bila salah satu mode `student` atau kategori `student_contact`), dan pengirim tidak sedang `ban`.
  - **Kuota 10 per hari**: laporan dan `reportQuotas/{uid}` ditulis dalam satu batch. Rules memakai `getAfter(reportQuotas/{uid})` untuk memastikan `count` naik tepat 1 dari nilai sebelumnya (atau `1` bila `day` berganti), `day` sama dengan tanggal WIB dari `request.time`, dan `count <= 10`. Dokumen `reportQuotas/{uid}` hanya boleh ditulis pemiliknya, hanya field `day` dan `count`, dan tidak boleh dihapus (supaya kuota tidak bisa direset dari klien).
  - **read/update** hanya moderator (`exists(moderators/{request.auth.uid})`); update tidak boleh mengubah `reporterId`, `target`, `evidence`, `category`, `priority`, `createdAt`.
  - delete ditolak.
- `sanctions/{uid}`: baca oleh pemiliknya dan moderator; tulis hanya moderator.
- Pesan grup: `deletedByRole == 'moderator'` hanya boleh ditulis moderator; aturan kirim pesan, gabung grup, dan buat grup menolak bila `sanctions/{uid}` aktif (bisu, suspend, ban). Blokir permanen menolak semua tulis.

Indeks komposit yang dibutuhkan:

- `reports`: `status` (in) + `createdAt` desc (antrean)
- `reports`: `reportedUid` + `createdAt` desc (laporan lain tentang terlapor)

## Mode dummy

Dengan `VITE_USE_MOCK_DATA=true`, moderasi memakai data contoh yang disimpan di `localStorage` (`gm.mock.moderation.v1`) supaya sanksi tetap ada saat berganti akun contoh (`VITE_MOCK_USER=adult|student`). Rizky (akun dewasa) adalah moderator contoh. Untuk kembali ke data awal, hapus kunci itu dari localStorage lalu muat ulang.
