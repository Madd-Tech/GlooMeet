# Batch 2 (Prompt 2.1): fondasi data grup

Branch `batch-2-grup`, dibuat dari `Madd` (sesudah PR #9). Belum ada layar Jelajah, Buat, Detail, atau Chat. Isinya service, hook, aturan grup, dan mode dummy yang dipakai B (2.2–2.8) dan A (Batch 3 dan 5).

## Yang dibuat

- **`src/features/groups/groupRules.ts`**: fungsi murni tanpa Firestore. Isinya `canSeeGroup`, `canJoinGroup` (mengembalikan `'ok' | 'full' | 'student_only' | 'limited_mode' | 'banned' | 'sanctioned' | 'already_member'`), `canCreateStudentOnlyGroup`, `canManageMembers`, `canEditSettings`, `canChangeRole`, `canRemoveMember`, `canTransferOwnership`, `isValidCapacity`, `canCreateGroupToday`/`nextQuota` (3 grup per hari WIB), `activeSanction`, `canSendMessage`, dan `groupViewer(status, profile)`. Memakai `isStudent` dari `lib/accountRules.ts` dan `dayKey` dari `lib/date.ts`; keduanya tidak diubah.
- **Satu interface `GroupsService`, dua implementasi:**
  - `firestoreService.ts`: setiap aksi yang mengubah `memberCount` (gabung, terima permintaan, keluar, keluarkan anggota) memakai `runTransaction`: baca grup, cek kapasitas/ban/sanksi, tulis anggota, lalu ubah `memberCount` dalam satu transaksi. `createGroup` juga transaksi: cek kuota, tulis grup + pemilik (`memberCount: 1`) + kuota.
  - `mockService.ts`: in-memory dengan listener tiruan, aktif bila `DEV && VITE_USE_MOCK_DATA === 'true'`. Tidak ikut ke build produksi (sudah dicek di `dist`).
  - `serviceGuards.ts`: pengecekan yang dipakai kedua implementasi, supaya keduanya menolak hal yang sama dengan `GroupError` yang sama. Pesan Bahasa Indonesia ada di `groupErrorMessage(error)`.
- **Hook realtime** (semua ber-JSDoc, listener dilepas saat unmount): `useGroup`, `useGroupMembers`, `useMyMembership`, `useMyGroups`, dan kerangka `useGroupMessages` (50 pesan terbaru + `loadMore`).
- **`useGroupActions()`** mengikat semua aksi ke user dari `useAuth()`, dengan signature seperti di prompt: `joinPublicGroup(groupId)`, `sendMessage(groupId, text)`, dst.
- **`mockData.ts`**: 8 grup (publik/privat, 1 khusus pelajar, 1 penuh, 1 sepi), 20 nama sintetis, 30 pesan di 2 grup (1 disematkan, 1 dihapus), 1 permintaan pending, dan 1 ban. User dummy auth sudah menjadi anggota beberapa grup.
- **`/dev/grup`** (hanya saat dev): pratinjau semua hook, tombol gabung/minta/batal/keluar, dan kirim pesan.

## Untuk A: cara pakai

```tsx
import { useMyGroups, useMyMembership, useGroup, canRemoveMember } from '../../features/groups'

// Tab Pesan: grup yang saya ikuti, urut lastActivityAt terbaru
const { groups, loading } = useMyGroups()           // [{ group, member }]

// Halaman di dalam grup (Batch 3 sesi, Batch 5 utas)
const { group } = useGroup(grupId)
const { isMember, role, isAdmin, isOwner, joinRequestStatus } = useMyMembership(grupId)
if (canRemoveMember(role, target.role)) { /* tampilkan tombol */ }
```

- `isAdmin` bernilai true untuk admin **dan** pemilik.
- Aksi yang gagal melempar `GroupError`. Tampilkan pesannya dengan `groupErrorMessage(error)`.
- Anggota sudah membawa `displayName`, `photoURL`, dan `accountMode`, jadi tidak perlu membaca `users`.

## Perubahan bersama (commit `shared:`, perlu disetujui berdua)

1. `GroupMember` dan `GroupJoinRequest`: tambah `displayName`, `photoURL?`, `accountMode` (disalin saat bergabung/meminta). `GroupJoinRequest` ini **tambahan di luar rencana awal**: admin perlu datanya untuk menulis dokumen anggota saat menerima permintaan, tanpa membaca `users`.
2. `MessageBase`: `deletedAt?`, `deletedBy?`, `pinned?`. Hapus = soft delete, dan teks pesan teks dikosongkan.
3. `groupNote` dipindah ke `groups/{id}/meta/note` (tipe `GroupNote`, `groupNoteDoc()`), supaya grup privat tidak membocorkan catatan ke non-anggota. `Group.groupNote` ditandai `@deprecated`, belum dihapus.
4. Tipe baru: `GroupBan`, `GroupCreateQuota`, `Block`, `SanctionLevel`, `SanctionEntry`, `Sanction`, `Moderator`.
5. `paths.ts` (hanya tambahan): `groupBans`, `groupBan`, `groupNoteDoc`, `groupCreateQuotaDoc`, `blockDoc` (id `blocker_blocked`, berarah), `sanctionDoc`, `moderatorDoc`. Fungsi `groupMembers`/`groupMember`/`groupJoinRequests`/`groupJoinRequest` sudah ada sebelumnya.
6. **`memberCount` ditulis klien lewat transaksi.** CLAUDE.md menyebutnya "ditulis server", tapi tanpa Cloud Functions tidak ada jalan lain. JSDoc diganti menjadi "hanya diubah lewat transaksi di `features/groups`, divalidasi rules". Usul: CLAUDE.md ikut disesuaikan setelah disepakati.
7. `VITE_USE_MOCK_DATA` ditambahkan ke `.env.example` dan `vite-env.d.ts`.
8. **Layout responsif tablet dan desktop** (`src/components/layout`, `src/styles`), mengikuti varian Tablet (834) dan Desktop (1440) di prototipe:
   - Mobile (< 768px): tidak berubah, satu kolom 480px dan nav bawah.
   - Mulai `md` (768px): `SideRail` menggantikan nav bawah. Isinya pil `--pill` 76px di kiri dengan logo, 5 tab (yang aktif bergeser keluar dengan lingkaran oranye dan lekukan), lalu Tentang, ganti tema, dan Keluar. Nama tab menjadi `title` dan teks sr-only.
   - Lebar kolom per route lewat `handle: { pageWidth: 'narrow' | 'mid' | 'wide' }` (480 / 760 / penuh, default `narrow`), dibaca `usePageWidth()`. Kolom `narrow` dan `mid` diberi garis `--line` kiri-kanan, sama dengan `.lay-col` di prototipe.
   - Token baru: `--content-mid`, `--rail-width`, `--elev-rail`/`shadow-rail`. Kelas `.gm-rail-item` di `components.css` untuk lingkaran aktif bertopeng.
   - Rute `grup` (Jelajah) sudah diberi `pageWidth: 'wide'` untuk daftar + panel detail di 2.2.

## Keputusan

- Daftar + panel detail (Jelajah grup, Pesan): daftar 380px di tablet dan 460px di desktop, sesuai prototipe. Pola ini dicontohkan di `/dev/grup`; `useMediaQuery(MEDIA.tablet)` (`src/hooks`) dipakai bila strukturnya berbeda (panel kanan vs halaman sendiri).

- Pemilik tidak bisa keluar sebelum memindahkan kepemilikan (`owner_must_transfer`). Pemilik lama menjadi admin.
- Bisu 24 jam tidak menghalangi bergabung, hanya mengirim pesan. Suspend dan blokir menghalangi keduanya. Sanksi berwaktu berakhir tepat pada `until`.
- `canEditSettings`: pemilik dan admin. `canChangeRole`: hanya pemilik, dan tidak terhadap pemilik.
- `listGroups` memakai cursor berupa id grup terakhir. `findSimilarGroups` mencocokkan `topic` persis, karena Firestore tidak punya pencarian fuzzy.

## Perbedaan dari prototipe

- Rail: hover memakai `--pill-ink` 20% (prototipe `rgba(127,127,127,.2)`), supaya tetap memakai token. Lingkaran logo di mode gelap memakai `--surface` dengan logo `--acc`.
- Rail `sticky` setinggi layar. Prototipe berupa frame dengan tinggi tetap.
- Tombol Keluar di rail memanggil `logout()` langsung. Prototipe mengarah ke layar Main.

## Uji

- `npm run check` lolos: typecheck, lint, **211 tes** (55 baru: 30 aturan grup + 25 perilaku service dummy), dan build.
  - Batas kapasitas 2/100: kapasitas tidak bisa di bawah jumlah anggota.
  - Pergantian hari kuota tepat 00.00 WIB, termasuk kasus jam UTC yang berbeda tanggal.
  - Sanksi yang baru saja berakhir.
- Dicek di browser (`/dev/grup`, dummy, akun dewasa, mode gelap):
  - Grup khusus pelajar tidak muncul.
  - Gabung "Statistika untuk Skripsi" langsung menambah "Grup saya" dan mengubah hitungan menjadi 5/50.
  - Kirim pesan langsung muncul, dan grup naik ke urutan teratas.
- Layout responsif dicek di browser pada 390×844 (nav bawah, tanpa scroll horizontal), 834×1112 mode gelap (rail krem, daftar 380px + detail), dan 1440×900 / 1280×800 mode terang (rail, tab aktif, daftar 460px + detail, cincin fokus keyboard putih di rail, target 48px).
- **Implementasi Firestore belum diuji ke Firestore/emulator.** Lihat TODO rules.

## Belum di cakupan / TODO

- [ ] **Rules grup** (prompt berikutnya). Blok `groups` di `firestore.rules` masih memakai field lama (`publik`, `adminUid`, `hanyaPelajar`, `isPelajar()`), jadi semua query dan transaksi Firestore di PR ini akan ditolak sampai rules diperbarui. Yang dibutuhkan:
  - baca kartu grup sesuai `canSeeGroup` (query wajib memfilter `studentOnly`/`visibility`, dan service sudah melakukannya);
  - `memberCount` hanya ±1 bersamaan dengan create/delete dokumen anggota;
  - user boleh membaca `bans/{uid}` dan `sanctions/{uid}` miliknya;
  - rules collection group `members` untuk `useMyGroups`;
  - kuota `groupCreateQuotas/{uid}`.
- [ ] **Index Firestore**: collection group `members.uid`, dan `groups` (`studentOnly`/`visibility`/`topic`/`targetLevel` + `lastActivityAt desc`). Repo belum punya `firestore.indexes.json`.
- [ ] Pertanyaan untuk A: **pratinjau pesan terakhir** di tab Pesan tidak bisa disimpan di dokumen grup karena kartu grup privat terbaca non-anggota. Pilihan: dokumen `groups/{id}/meta/lastMessage` (hanya anggota), atau dibaca dari `useGroupMessages(id)` dengan limit 1.
- [ ] `useGroupMessages`: pesan terhapus, pin, audience, blokir, dan penanda belum dibaca (Prompt 2.4).
- [ ] Sesuaikan CLAUDE.md soal `memberCount` setelah disepakati.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
