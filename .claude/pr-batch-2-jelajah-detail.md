# Batch 2 (Prompt 2.2): Jelajah Grup, Detail Grup, dan alur bergabung

Branch `batch-2-grup`, lanjutan PR #10 (fondasi data grup, sudah di-merge). Fokus ke fungsi dan keadaan layar. Visual memakai komponen `components/ui` dan token; penyesuaian detail desain menyusul di prompt terpisah.

## Yang dibuat

### Jelajah Grup (`/grup`)
- **Rekomendasi untukmu**: grup dengan topik yang cocok dengan minat profil, urut aktivitas terakhir, maks. 6 kartu, tanpa grup yang sudah diikuti. Bagian ini disembunyikan kalau user belum punya minat, sedang mode terbatas, atau sedang memakai filter/pencarian.
- **Semua grup**: filter Topik (tag minat dari `features/onboarding/interestTags.ts`) dan Jenjang (SMA/SMK, Kuliah, Umum/Bekerja, Campuran), urut aktivitas terakhir, **Muat lebih banyak** dengan cursor (20 per halaman).
- **Cari grup**: disaring di client dari grup yang sudah dimuat (nama dan topik). Kalau masih ada halaman berikutnya, muncul keterangan bahwa hasil mungkin belum lengkap.
- **Kartu grup**: nama, topik, jenjang, Publik/Privat (ikon gembok), Khusus pelajar, "12/30 anggota" + bilah kapasitas, aktivitas terakhir (`formatRelatif`), dan penanda "Sudah bergabung".
- **Buat grup** di header, disembunyikan di mode terbatas.
- **Keadaan**: memuat (skeleton kartu), kosong ("Belum ada grup yang cocok" + Reset filter + Buat grup), error ("Grup belum bisa dimuat" + Coba lagi).
- **Tablet/desktop**: kartu membuka detail di panel kanan (`?grup=id`), kolom daftar 400px (tablet), 520px (lg), dan 640px (xl). Di mobile kartu membuka `/grup/:grupId`.

### Detail Grup (`/grup/:grupId`)
- Info: nama, tanggal dibuat, topik, jenjang, publik/privat, khusus pelajar, aktivitas terakhir, anggota/kapasitas + sisa tempat, deskripsi.
- **Anggota**: anggota melihat cuplikan avatar dan daftar lengkap (Sheet). Non-anggota hanya melihat jumlah.
- **Tombol aksi** dari `canJoinGroup()` lewat `joinAction()`:

  | Keadaan | Tampilan |
  |---|---|
  | publik | "Gabung grup" → konfirmasi → transaksi join → Chat Grup |
  | privat | "Minta bergabung" → Sheet pesan opsional (maks. 200) → "Permintaan terkirim" + "Batalkan permintaan" |
  | sudah anggota | "Buka chat" |
  | penuh | tombol nonaktif "Grup penuh" |
  | mode terbatas | "Verifikasi email untuk bergabung" → `/cek-email` |
  | dilarang / disanksi / khusus pelajar | keterangan singkat tanpa tombol |

- **Menu ⋯**: Salin link grup, Pengaturan grup (admin/pemilik), Keluar grup (anggota; pemilik diberi penjelasan untuk menyerahkan kepemilikan dulu), Laporkan grup (nonaktif, "Segera tersedia", menunggu Prompt 2.6).
- **Grup tidak tersedia**: grup tidak ada atau tidak boleh dilihat (mis. khusus pelajar dibuka akun dewasa) → pesan + tombol ke Jelajah.
- **`UpcomingSessionsSlot`**: slot "Sesi mendatang" dengan TODO untuk A (Batch 3).

### Join yang aman
- Transaksi join (sudah dari PR #10) menolak grup penuh, khusus pelajar yang tidak cocok, user dilarang/disanksi, dan yang sudah anggota.
- Pemetaan pesan di **`src/features/groups/groupErrors.ts`** (dulu `errors.ts`). `joinErrorMessage()` menampilkan **"Grup baru saja penuh"** bila kursi terakhir diambil orang lain di antara layar dimuat dan tombol ditekan.
- Test: dua join bersamaan saat sisa satu kursi → hanya satu berhasil, yang lain `full`.
- TODO Batch 5 (A) untuk notifikasi ke admin ada di `requestToJoin` kedua implementasi.
- Semua tombol aksi punya `loading` dan menolak tekan ganda.

## Perubahan di `features/groups`
- `watchJoinBlockers(groupId, uid)` (ban grup + sanksi) dan hook **`useJoinState(groupId)`**: grup, keanggotaan, ban, sanksi, dan keadaan tombol dalam satu hook.
- `joinState.ts` (`joinAction`), `exploreGroups.ts` (`searchGroups`, `pickRecommendations`, `LEVEL_LABEL`, `LEVEL_FILTERS`, `memberCountLabel`, `groupInitials`).
- Filter jenjang ikut menampilkan grup **Campuran** (Firestore: `targetLevel in [level, 'mixed']`).
- Dummy: 16 grup tambahan supaya ada halaman kedua; topik `IELTS` diganti `Bahasa Inggris IELTS` agar sama dengan tag minat.

## Perubahan bersama (commit `shared:`)
- `src/components/ui/Skeleton.tsx` + ekspor di `index.ts`. Kotak `bg-track` berdenyut, `aria-hidden`; denyut mati lewat aturan reduced-motion global.

## Perbedaan dari prototipe dan prompt
- **Gabung grup publik memakai Sheet konfirmasi** dulu (prototipe), baru transaksi lalu ke Chat Grup. Prompt meminta langsung.
- **Filter dipilih lewat Sheet** (tombol Topik/Jenjang), seperti prototipe, bukan deretan chip. Filter "Aktivitas" di prototipe belum dibuat karena belum ada datanya.
- Teks kosong mengikuti prototipe: "Belum ada grup yang cocok" + "Reset filter" (prompt: "Belum ada grup untuk filter ini" + "Hapus filter").
- Rekomendasi tanpa label "AI" dan tanpa alasan per kartu: rekomendasinya dari minat, bukan GlooAI.
- Detail: non-anggota tidak melihat daftar admin (prototipe menampilkannya), karena daftar anggota hanya untuk anggota. Menu "Blok grup ini" belum ada.
- Tombol aksi Detail ada di bawah info grup, bukan footer menempel: Detail ada di AppLayout dengan nav bawah.
- Kolom daftar di tablet/desktop lebih lebar dari prototipe (380/460px → 400/520/640px) supaya kartu rekomendasi tidak terpotong di tepi panel detail; mulai 1280px dua kartu tampil utuh.
- Jenjang `general` berlabel "Umum/Bekerja" seperti prototipe.

## Uji
- `npm run check` lolos: typecheck, lint, **228 tes** (17 baru), build.
- Manual dengan mode dummy (`VITE_USE_MOCK_DATA=true`, `VITE_USE_MOCK_AUTH=true`):
  - **Dewasa** (`VITE_MOCK_USER=adult`):
    - Jelajah tidak menampilkan "Biologi SMA Khusus Pelajar"; membuka `/grup/g-biologi-pelajar` → "Grup tidak tersedia".
    - Rekomendasi muncul dari minat (Statistika, Kalkulus, Pemrograman).
    - Muat lebih banyak: 20 → 23 grup, lalu tombolnya hilang.
    - Cari "kalkulus" → 3 grup; tambah filter SMA/SMK → keadaan kosong dengan Reset filter dan Buat grup.
    - `g-statistika` (publik): Gabung grup → konfirmasi → pindah ke `/grup/g-statistika/chat`; kembali ke detail → "Buka chat", 5/50 anggota, daftar anggota terlihat.
    - `g-ielts` (privat): Minta bergabung dengan pesan → "Permintaan terkirim" → Batalkan permintaan → kembali "Minta bergabung".
    - `g-kalkulus-penuh`: tombol nonaktif "Grup penuh".
    - `g-basis-data` (pemilik): menu → Keluar grup → penjelasan serah kepemilikan + Buka pengaturan.
  - **Pelajar** (`VITE_MOCK_USER=student`): grup khusus pelajar muncul di Jelajah dan Rekomendasi; detailnya menampilkan "Gabung grup".
  - Desktop 1280px mode gelap: daftar + panel detail, kartu terpilih ditandai, panel berganti saat kartu lain diklik. Mobile 390px mode terang. Konsol tanpa error.
- Belum diuji ke Firestore/emulator: rules grup masih menunggu prompt rules.

## Catatan
- Prettier menyeragamkan tanda kutip di placeholder BuatGrup, ChatGrup, PengaturanGrup, dan UtasGrup (tanpa perubahan perilaku).

## TODO
- [ ] Rules: user boleh membaca `groups/{id}/bans/{uid}` dan `sanctions/{uid}` miliknya (dipakai `watchJoinBlockers`); query `targetLevel in [...]` butuh indeks komposit bersama `studentOnly`/`visibility` dan `lastActivityAt`.
- [ ] Batch 3 (A): isi `UpcomingSessionsSlot`.
- [ ] Batch 5 (A): notifikasi permintaan bergabung.
- [ ] Prompt 2.6: aktifkan "Laporkan grup".
- [ ] Mock user di `features/auth/mockUsers.ts` punya minat di luar daftar tag (mis. "Kalkulus", "Pemrograman"); dibiarkan karena milik Batch 1.
