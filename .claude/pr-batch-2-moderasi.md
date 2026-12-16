# Batch 2 (Prompt 2.6): blok, lapor, sanksi, dan halaman moderator

Branch `batch-2-grup`, PR ke `Madd`. Acuan desain: prototipe "GlooMeet — Prototipe" (layar Moderasi, Chat Grup, Detail Grup, Pengaturan).

## Yang dibuat

### Blok (`src/features/moderation`)
- `useBlockedUsers()` → `{ blocks, blockedUids, isBlocked(uid), loading, error }` dan `useBlockActions()` → `{ blockUser(uid, info?), unblockUser(uid) }`, dengan JSDoc. Data di `blocks/{blockerUid}_{blockedUid}`. **A memakainya untuk pesan pribadi di Batch 5.**
- Di chat grup, pesan orang yang diblok disembunyikan di balik baris "Tampilkan pesan dari akun yang kamu blokir" (sekali ketuk untuk membuka).
- `BlockConfirmSheet` (teks dari prototipe) dan **`BlockedUsersList`** untuk **dipasang A di Pengaturan**. Halaman Pengaturan tidak saya ubah.

### Lapor
- `ReportSheet`: 7 alasan, catatan opsional maks. 500 karakter dengan penghitung, pilihan "Blok juga orang ini", dan teks sukses dari prompt.
- Tersedia dari menu pesan di chat ("Laporkan pesan ini", "Blok {nama}"), menu ⋯ Detail Grup ("Laporkan grup"), daftar anggota di Detail Grup, dan daftar anggota di Pengaturan Grup.
- Bukti diisi otomatis lewat `reportForMessage` / `reportForMember` / `reportForGroup`: groupId, messageId, cuplikan teks, nama pengirim, dan waktu.
- Prioritas `high` bila pelapor atau terlapor akun pelajar, atau kategorinya `student_contact`.
- Kuota 10 laporan per hari (WIB). Laporan dan `reportQuotas/{uid}` ditulis dalam satu transaksi.

### Halaman moderator
- `/moderasi` (antrean) dan `/moderasi/:laporanId` (tinjau). Akses lewat `useIsModerator()` (dokumen `moderators/{uid}`). Selain moderator melihat **404 biasa**.
- Antrean: filter Baru/Ditinjau/Selesai, urut prioritas lalu waktu, Chip merah "Akun pelajar" untuk prioritas tinggi, dan keadaan memuat/kosong/gagal.
- Tinjau: kategori, catatan pelapor, bukti tertaut, konteks 5 pesan (2 sebelum, 2 sesudah), "Tentang terlapor" (riwayat sanksi, laporan lain), dan log tindakan.
- Membuka laporan mengubah status jadi `in_review`.
- Aksi:
  - **Tolak laporan** (alasan wajib).
  - **Hapus pesan** (soft delete, tampil "Pesan ini dihapus moderator").
  - **Sanksi bertingkat**: Peringatan → Bisu 24 jam → Suspend 7 hari → Blokir permanen. Sistem menandai "Disarankan" dari `sanctions/{uid}.history`, dan moderator bisa memilih tingkat lain dengan catatan wajib.
  - Semua aksi dicatat di `actions` dan `decision` laporan (aksi, tingkat, catatan, moderatorId, waktu).

### Efek sanksi di klien
- `useMySanction()` → `{ sanction, limits }`. `limits.sendMessage/joinGroup/createGroup` false saat bisu, suspend, atau blokir; `limits.write` false saat blokir permanen. Status berubah sendiri saat waktu sanksi habis.
- `SanctionBanner` di chat (menggantikan kolom tulis saat dibatasi) dan di Beranda.
- `canJoinGroup()` sekarang juga menolak saat **bisu** (sebelumnya hanya suspend dan blokir).

### Docs
- `docs/moderator.md`: menambah dan mencabut moderator lewat Firebase Console, arti tiap tingkat sanksi, cara mencabut sanksi, usulan rules dan indeks untuk Prompt 2.7, dan reset data dummy.

## Perubahan bersama (`shared:`)

Commit `664be68`:
- `src/types/moderation.ts`: kategori laporan, `ReportEvidence`, `ReportDecision`, log `actions`, `ReportQuota`, dan nama/foto terblokir di `Block`. `ReportAction` lama dihapus karena tidak dipakai di mana pun.
- `src/types/message.ts`: `deletedByRole?: 'admin' | 'moderator'`.
- `src/lib/firestore/paths.ts`: `reportDoc`, `reportQuotaDoc`, `blocksCol`, dan koleksi `reportQuotas`.

## Di luar folder sendiri

- `src/pages/jadwal/Jadwal.tsx` (milik A): satu baris `<SanctionBanner />` di atas placeholder, karena prompt meminta banner di Beranda. A bisa memindahkannya saat Jadwal dibangun.
- `GroupsService` mendapat `getMessageContext` dan `moderatorDeleteMessage`, untuk konteks bukti dan hapus pesan oleh moderator.

## Keputusan yang diambil

- **Aturan dan data mengikuti prompt, tata letak mengikuti prototipe.**
- Alasan sanksi yang dilihat terlapor adalah teks umum per kategori. Catatan moderator hanya tersimpan di laporan.
- Bila sanksi yang lebih ringan diberikan saat sanksi yang lebih berat masih aktif, yang berat tetap berlaku; yang ringan hanya masuk riwayat.
- Bisu tetap boleh melapor dan memblok. Blokir permanen menolak semua tulis, termasuk lapor dan blok.
- Hapus pesan oleh moderator tidak menutup laporan; moderator tetap memutuskan tolak atau sanksi.
- Hapus pesan dan pencatatan di laporan adalah dua tulisan terpisah (pesan dulu, lalu log). Bila log gagal, pesan sudah terhapus dan moderator bisa mengulang.
- Mode dummy: data moderasi disimpan di localStorage (`gm.mock.moderation.v1`) supaya sanksi tetap ada saat berganti `VITE_MOCK_USER`. Rizky adalah moderator contoh, dan ada 4 laporan contoh. Data dummy tidak ikut ke build produksi (sudah dicek di `dist`).

## Perbedaan dari prototipe

- **Tingkat sanksi**: prototipe memakai "Batasi fitur 7 hari / Suspend 30 hari"; dipakai versi prompt (Bisu 24 jam / Suspend 7 hari). "Tolak laporan" tetap jadi pilihan pertama di daftar seperti prototipe.
- **Filter antrean**: prototipe memakai Prioritas/Semua/Selesai; dipakai Baru/Ditinjau/Selesai dari prompt, dengan prioritas tinggi selalu di atas. Filter memakai `Chip` karena belum ada komponen segmented di `ui`.
- **Kartu statistik**: prototipe menampilkan tiga kartu (terbuka, prioritas, rata-rata respons); diganti satu baris "N laporan · M prioritas tinggi".
- **"Hapus pesan"** jadi tombol terpisah (tidak ada di prototipe; diminta prompt).
- Tombol "Nanti" kembali ke antrean, sama seperti prototipe.

## TODO

- **Batch 5 (A)**: notifikasi sanksi ke terlapor (ditandai `TODO(Batch 5, A)` di `TinjauLaporan.tsx` dan `mockService.ts`), pesan pribadi memakai `useBlockedUsers`, dan memasang `BlockedUsersList` di Pengaturan.
- **Prompt 2.7**: rules untuk `reports`, `reportQuotas`, `blocks`, `sanctions`, `moderators`, `deletedByRole`, dan batasan sanksi pada pesan/gabung/buat grup; indeks `reports` (lihat `docs/moderator.md`).
- Dari prototipe, belum dibuat: switch "Teruskan ke tim keselamatan anak", "Umur akun" di Tentang terlapor (perlu `users/{uid}.createdAt` yang boleh dibaca moderator), dan statistik rata-rata respons.
- Laporan grup belum punya tindakan khusus grup (hanya tolak).
- Tautan "Ajukan banding" di banner sanksi.

## Cara uji

`npm run check` lolos (typecheck, lint, 317 test, build).

Uji manual dengan `VITE_USE_MOCK_AUTH=true`, `VITE_USE_MOCK_DATA=true`, mode terang dan gelap:

1. **Blok menyembunyikan pesan**: sebagai Rizky di Basis Data, Blok Bima → pesannya jadi baris tersembunyi, sekali ketuk tampil.
2. **Laporan dari akun pelajar berprioritas tinggi**: sebagai Nabila (`VITE_MOCK_USER=student`), laporkan pesan Dimas di UTBK → priority `high`. Laporan Rizky tentang Citra → `normal`.
3. **Moderator membisukan user**: sebagai Rizky, buka `/moderasi` → laporan contoh tentang Nabila → Bisu 24 jam + catatan. Lalu sebagai Nabila: banner bisu di Beranda, kolom tulis di chat UTBK diganti banner sampai waktunya habis. Gabung grup juga ditolak (tercakup unit test).
4. **User biasa tidak bisa membuka halaman moderator**: sebagai Nabila, `/moderasi` dan `/moderasi/r-contoh-1` menampilkan 404.

Catatan: localStorage terpisah per port. Kalau menjalankan dua server dev, salin `gm.mock.moderation.v1` antar-tab atau pakai satu port dan ganti `.env.local`.
