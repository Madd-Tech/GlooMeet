# Batch 2 (Prompt 2.3): Buat Grup

Branch `batch-2-grup`, di atas Prompt 2.2 (Jelajah dan Detail Grup). Kalau PR 2.2 belum dibuka, keduanya bisa masuk satu PR: gabungkan deskripsi ini dengan `.claude/pr-batch-2-jelajah-detail.md`. Fokus ke fungsi dan keadaan layar; detail visual menyusul.

## Yang dibuat

### Layar Buat Grup (`/grup/baru`)
- **Field:**
  - Nama grup (3–40 karakter).
  - Topik: chip, pilih satu dari tag minat yang sama dengan Jelajah.
  - Jenjang anggota: SMA/SMK, Kuliah, Umum/Bekerja, Campuran. Nilai awal mengikuti jenjang di profil.
  - Deskripsi: opsional, maks. 300 dengan penghitung `n/300`.
  - Privasi: Publik/Privat, masing-masing dengan penjelasan satu kalimat.
  - Kapasitas: angka 2–100, default 30.
- **Khusus pelajar:** sakelar yang hanya tampil untuk akun pelajar, dengan keterangan bahwa pilihan ini tidak bisa diubah setelah grup dibuat.
- **Validasi:** dicek saat blur dan saat submit; error hilang begitu input diperbaiki. Saat submit, fokus pindah ke field pertama yang salah. Semua input punya label yang terlihat.
- **Grup serupa:** "Buat grup" mencari grup aktif dengan topik dan jenjang sama (maks. 3, hanya yang boleh dilihat user). Kalau ada, Sheet "Sudah ada grup aktif yang membahas topik ini" menampilkan kartu kecil dengan "Lihat grup", plus "Tetap buat grup baru". Kalau tidak ada, grup langsung dibuat. Kalau pencarian gagal, grup tetap dibuat, karena cek ini hanya saran.
- **Kuota 3 grup per hari** (hari kalender WIB): dicek realtime sebelum form dipakai. Kalau habis, muncul "Kamu sudah membuat 3 grup hari ini. Coba lagi besok." dan seluruh form serta tombol nonaktif.
- **Mode terbatas, belum onboarding, atau sedang disanksi:** diarahkan ke Jelajah dengan pesan di bagian atas. Route `grup/baru` kini memakai `handle: limited` supaya halaman sendiri yang mengarahkan.
- **Gagal simpan:** pesan error dan tombol "Coba lagi" muncul tanpa menghapus isian form.
- **Tombol "Buat grup":** punya keadaan loading dan menolak tekan ganda.

### Setelah dibuat
- Pindah ke `/grup/:id/chat` (replace, jadi tombol kembali tidak membuka form lagi).
- Chat Grup yang belum punya pesan menampilkan `NewGroupWelcome`: "Grupmu sudah siap. Ajak teman atau mulai obrolan pertama." dengan tombol "Salin link undangan". Layar chat sendiri masih placeholder; komponen ini disiapkan sebagai keadaan kosongnya.

### Lapisan data (`features/groups`)
- **`createGroup`:** sudah satu transaksi sejak PR #10: dokumen grup (`ownerId`, `memberCount` 1, `createdAt`/`lastActivityAt` = `serverTimestamp()`), anggota pemilik (role `owner`, menyalin `displayName`/`photoURL`/`accountMode`), dan `groupCreateQuotas/{uid}`. Sekarang transaksi ini juga membaca `sanctions/{uid}` dan menolak user yang sedang disanksi.
- **`findSimilarGroups(viewer, topic, level)`:** topik sama dan jenjang sama (Campuran cocok dengan semua), aktif dalam 30 hari terakhir, urut aktivitas terbaru, maks. 3. Logikanya ada di fungsi murni `pickSimilarGroups`.
- **`watchCreateBlockers(uid)` dan `useCreateGroupGate()`:** membaca kuota hari ini dan sanksi. Fungsi murni `createGroupBlock` mengembalikan `limited_mode`, `sanctioned`, atau `quota_exceeded`.
- **Bentuk kuota untuk rules (Prompt 2.7):** `groupCreateQuotas/{uid} = { day: 'YYYY-MM-DD' (WIB), count }`, ditulis di transaksi yang sama dengan grup.
- **Batas teks:** nama maks. 40 dan deskripsi maks. 300, sama dengan form.

## Keputusan dan perbedaan dari prompt atau prototipe

| Hal | Prompt | Prototipe | Dipakai |
|---|---|---|---|
| Jenjang | 3 pilihan | 4 (+ Campuran) | 4, ikut prototipe |
| Panjang nama | 3–60 | maks. 40 | 3–40, ikut prototipe |
| Khusus pelajar untuk akun dewasa | disembunyikan | tampil nonaktif + penjelasan | disembunyikan, sesuai Definisi Selesai |
| Kapasitas | input angka | slider | input angka; slider butuh komponen bersama baru |
| Cek grup serupa | Sheet, hanya kalau ada | layar langkah bergaya GlooAI, selalu tampil | Sheet; pengecekan ini bukan AI |
| Setelah dibuat | ke Chat Grup | layar "Grup dibuat!" + salin link undangan | ke Chat Grup; salin link ada di keadaan kosong chat |

Catatan lain:
- **Nama koleksi kuota:** prompt menyebut `groupCreateQuota/{uid}`, tapi `lib/firestore/paths.ts` (file bersama) sudah memakai `groupCreateQuotas`, jadi nama itu yang dipakai.
- **Arti "sedang disanksi":** sanksi aktif apa pun (bisu 24 jam, suspend 7 hari, blokir), karena user yang dibisukan tidak bisa mengobrol di grup barunya. Peringatan tidak menghalangi.
- **Arti "grup aktif":** ada aktivitas dalam 30 hari terakhir.

## Uji
- **`npm run check`:** typecheck, lint, test, dan build lolos, dengan **267 test** (20 baru untuk Buat Grup).
- **Manual mode dummy, akun dewasa:**
  1. `/grup/baru` tidak menampilkan opsi Khusus pelajar. Jenjang awal Kuliah, kapasitas 30.
  2. Kirim form kosong: muncul "Nama grup minimal 3 huruf." dan "Pilih satu topik.", dan fokus pindah ke Nama grup. Setelah diisi, kedua error hilang.
  3. Nama "Basis Data Kilat", topik Basis Data, jenjang Kuliah → Sheet grup serupa menampilkan "Basis Data Kelas Malam" → "Tetap buat grup baru" → pindah ke `/grup/g-baru-1/chat` dengan "Grupmu sudah siap".
  4. Grup ke-2 (Pajak) dan ke-3 (Sejarah) langsung dibuat tanpa Sheet.
  5. Buka Buat grup lagi: muncul "Kamu sudah membuat 3 grup hari ini. Coba lagi besok.", dan form serta tombol nonaktif.
- **Manual mode dummy, akun pelajar** (`VITE_MOCK_USER=student`):
  1. Opsi Khusus pelajar tampil dengan keterangannya, jenjang awal SMA/SMK.
  2. Topik Biologi + Khusus pelajar → Sheet menampilkan "Biologi SMA Khusus Pelajar" dan "Biologi Sel dan Genetika" → tetap buat.
  3. Detail grup baru menampilkan chip Khusus pelajar, 1/30 anggota, dan pemilik sebagai anggota.
- **Mode terbatas** (`VITE_MOCK_STATUS=unverified`): `/grup/baru` mengarah ke Jelajah dengan "Verifikasi emailmu dulu untuk membuat grup.", dan tombol Buat grup tersembunyi.
- **Mode gelap** di 390px: dicek.
- **Belum diuji:**
  - Keadaan "gagal simpan + Coba lagi" belum bisa dipicu di mode dummy, jadi hanya diperiksa lewat kode.
  - Firestore belum diuji, karena rules grup menunggu Prompt 2.7.

## TODO
- [ ] Prompt 2.7 (rules):
  - izinkan user membaca `groupCreateQuotas/{uid}` dan `sanctions/{uid}` miliknya;
  - validasi kuota dan bentuk dokumen saat membuat grup;
  - indeks komposit `topic` + `lastActivityAt` (desc) untuk grup serupa.
- [ ] Layar Chat Grup: pakai `NewGroupWelcome` sebagai keadaan kosong.
- [ ] Desain: slider kapasitas (komponen bersama) dan tampilan form saat nonaktif.
