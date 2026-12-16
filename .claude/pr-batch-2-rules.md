# Batch 2 (Prompt 2.7): security rules dan indeks Firestore untuk grup, chat, dan moderasi

Branch `batch-2-grup`, PR ke `Madd`. **Rules belum di-deploy.** Deploy dilakukan setelah A ikut review, sesuai `docs/batch-2-integrasi.md`.

## Yang dibuat

### `firestore.rules`
Bagian yang diubah hanya blok `match /groups/{g}` dan blok baru di bawahnya. Semua fungsi baru berawalan `group` atau `mod`. Fungsi users milik A (`userEmailVerified`, `userIsStudent`, `userData`) dipanggil tanpa diubah.

- **groups**
  - Baca:
    - Mode terbatas hanya melihat grup publik non-khusus-pelajar.
    - Grup khusus pelajar hanya untuk akun pelajar dan moderator.
    - Filter query Jelajah sudah sesuai rules.
  - Buat:
    - Email terverifikasi, tidak disanksi, dan `ownerId` adalah diri sendiri.
    - `memberCount == 1`, kapasitas 2–100, nama 3–40, topik 2–40, deskripsi maks. 300, enum valid, dan `hasOnly` keys.
    - `studentOnly` hanya boleh diisi pelajar.
    - Anggota pemilik dibuat di batch yang sama.
    - `groupCreateQuotas` naik tepat 1 untuk hari WIB, maks. 3.
  - Ubah:
    - Field pengaturan hanya oleh admin atau pemilik, dengan kapasitas ≥ `memberCount`.
    - `lastActivityAt` oleh anggota, harus sama dengan `request.time`.
    - `ownerId` hanya lewat serah kepemilikan yang berpasangan dengan perubahan role.
    - `memberCount` ±1 lewat penanda `meta/memberChange`.
    - `studentOnly` dan `createdAt` terkunci.
  - Hapus: tidak bisa dari klien.
- **members**
  - Baca: anggota, moderator, dan dokumen milik sendiri. Collection group `members` juga terbaca untuk dokumen milik sendiri.
  - Buat: gabung sendiri ke grup publik (kapasitas, larangan, khusus pelajar, sanksi, dan `accountMode` sama dengan profil); admin menerima permintaan (data disalin dari permintaan pending); atau pemilik saat membuat grup.
  - Ubah: role hanya oleh pemilik.
  - Hapus: keluar sendiri (bukan pemilik), admin mengeluarkan anggota biasa, atau pemilik mengeluarkan siapa pun selain pemilik.
- **messages**
  - Baca: anggota terverifikasi dengan `audience` yang cocok, dan moderator.
  - Buat: pesan `text` (1–2000), `audience: 'all'`, `createdAt == request.time`, nama dan foto pengirim sama dengan dokumen anggota, dan pengirim tidak sedang dibisukan atau disuspend.
  - Ubah: hanya admin atau moderator, untuk pin dan soft delete.
  - Hapus permanen tidak bisa.
- **meta**
  - `note`: ditulis admin.
  - `pins`: ditulis admin atau moderator, maks. 3.
  - `memberChange`: penanda anggota.
  - Ketiganya hanya terbaca anggota dan moderator.
- **joinRequests**
  - Dibuat sendiri untuk grup privat, dan boleh dikirim ulang setelah diputuskan.
  - Dibaca oleh pemohon dan admin.
  - Diputuskan admin.
  - Dihapus oleh pemohon (batal) atau admin.
- **bans**
  - Ditulis dan dibaca admin.
  - User boleh membaca larangan miliknya sendiri.
  - Pemilik tidak bisa dilarang.
- **blocks**
  - Hanya pemblok yang bisa membuat, membaca, dan menghapus.
  - Id dokumen harus `{blocker}_{blocked}`.
- **reports**
  - Dibuat user terverifikasi dengan `reporterId == uid`, `reporterMode` sama dengan profil, dan `reportedMode` sama dengan profil terlapor.
  - Prioritas dihitung ulang di rules.
  - Kuota `reportQuotas` maks. 10 per hari WIB.
  - Dibaca dan diubah hanya moderator. Identitas laporan terkunci, dan log tindakan hanya bertambah.
- **sanctions**: dibaca pemiliknya dan moderator, ditulis hanya moderator. Riwayatnya hanya bertambah.
- **moderators**: dibaca pemiliknya, tidak bisa ditulis dari klien.

### `firestore.indexes.json` (baru) dan `firebase.json`
- **Komposit `groups`** untuk Jelajah, rekomendasi, dan grup serupa. Isinya kombinasi filter viewer (`visibility` dan `studentOnly`), `topic`, dan `targetLevel`, ditambah `lastActivityAt` desc.
- **Komposit lain**:
  - `messages`: (`audience`, `createdAt`) untuk chat dan (`audience`, `pinned`) untuk pin;
  - `joinRequests`: (`status`, `createdAt`);
  - `reports`: (`status`, `createdAt` desc) dan (`reportedUid`, `createdAt` desc).
- **Field override** `members.uid` untuk collection group, dipakai `useMyGroups`.
- `firebase.json` sekarang merujuk file indeks ini. **Ini konfigurasi bersama.**

### Kode
- **`shared:`** tipe `GroupMemberChange` dan ref `groupMemberChangeDoc(groupId)`.
- `firestoreService.ts` grup menulis penanda `meta/memberChange` di join, keluar, terima permintaan, dan keluarkan anggota.

### Test (`npm run test:rules`)
- `tests/rules/groups.rules.ts` dan `tests/rules/moderation.rules.ts` mencakup 12 kasus wajib, ditambah kasus lulus pembanding: buat grup, terima permintaan, kirim pesan, serah kepemilikan, moderator membaca dan meninjau laporan, serta sanksi oleh moderator.
- Test `users` milik A tetap lulus.

### Docs
`docs/batch-2-integrasi.md` berisi checklist uji dengan akun sungguhan (mock dimatikan) dan catatan untuk A: struktur anggota, hook, renderer pesan, slot, dan rules lama.

## Keputusan
1. **`meta/memberChange`.** Rules di dokumen grup tidak tahu anggota mana yang berubah saat admin menerima atau mengeluarkan anggota. Penanda di batch yang sama membuat syarat "±1 bersama dokumen anggota" bisa dicek untuk semua alur. Penanda ini hanya terbaca anggota.
2. **Pesan `session` dari Batch 3 diizinkan.** Syaratnya: sesi ada setelah batch, `hostId` sama dengan pengirim, dan `parent` adalah grup ini. Tanpa ini, alur Buat Sesi A ke chat grup akan ditolak. Jenis lain menunggu kesepakatan.
3. **Soft delete.** `text` boleh berubah hanya menjadi `''`, bersamaan dengan pengisian `deletedAt`. Isi pesan yang dihapus tidak tersisa di database.
4. **Nama koleksi kuota** mengikuti kode, yaitu `groupCreateQuotas` (prompt menulis `groupCreateQuota`).
5. **Rules lama tidak disentuh**: fungsi `isMember`, `isAdmin`, dan `isPelajar`, serta blok `groups/{g}/utas` dan `groups/{g}/sessions`. Semuanya di luar wewenang Batch 2 dan sudah dicatat untuk A.

## Perbedaan dari prompt
- Prompt menyebut `groupCreateQuota`, sedangkan kode memakai `groupCreateQuotas`.
- Pesan `session` diizinkan selain `text` (keputusan 2).
- Ada koleksi tambahan yang ditulis kode tapi tidak disebut prompt: `meta/note`, `meta/pins`, `meta/memberChange`, dan `reportQuotas`.

## TODO
- [ ] A review rules (terutama keputusan 2 dan rules lama), lalu deploy berdua ke project uji dan jalankan `docs/batch-2-integrasi.md`.
- [ ] Indeks sesi A ditambahkan ke `firestore.indexes.json`.
- [ ] Kesepakatan `Group.sessionCreatePolicy?` dan rules-nya.
- [ ] Notifikasi moderator dan sanksi (Batch 5).
