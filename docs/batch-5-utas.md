# Batch 5.1A — Fondasi utas grup

## Ringkasan PR

Satu pesan utama memiliki paling banyak satu utas di `groups/{groupId}/threads/{rootMessageId}`. Balasan disimpan di subkoleksi `messages`. Anggota membuka utas lewat balasan pertama. Jawaban GlooAI bisa langsung memiliki utas tanpa balasan. Pembuat dan pengirim balasan otomatis mengikuti utas.

Commit `shared:` menambah `Thread`, ekspor tipe, nama koleksi dan helper Firestore. Metadata `lastReply*` belum ada sampai balasan pertama. ID disisipkan converter saat baca. Batas avatar 20 uid, pengikut 100 uid, preview 120 karakter. Jika kapasitas pengikut penuh, penambahan pengikut baru ditolak tanpa menghapus pengikut lama.

Tidak ada perubahan layar, router, desain, rules atau file grup dan moderasi. Perbandingan visual dengan prototipe belum berlaku untuk PR data ini. Chat pribadi, permintaan, penanda baca dan notifikasi dilanjutkan di 5.1B.

## Integrasi Batch 4

### Klien

Impor fungsi dari `src/features/threads`. Siapkan referensi pesan baru dan data jawaban GlooAI yang sudah memiliki `agentRunId` serta `steps`. Gunakan uid anggota pemanggil sebagai pembuat. Contoh berikut mengasumsikan pengiriman jawaban oleh klien sudah diizinkan. Rules saat ini belum mengizinkannya.

```ts
const batch = writeBatch(db)
const ref = doc(groupMessages(groupId))
batch.set(ref, { ...answer, id: ref.id, createdAt: serverTimestamp() })
await createThread({
  groupId,
  rootMessageId: ref.id,
  kind: 'glooai',
  createdBy: callerUid,
  contextMessageId: questionId,
  rootMessage: { text: answer.text, audience: answer.audience },
}, batch)
await batch.commit()
```

Gunakan ID pesan baru yang unik. Jika persiapan gagal, buang batch. Untuk jawaban yang sudah tersimpan, hilangkan `rootMessage` dan `batch` agar transaksi membaca induk. Utas anggota dibuat lewat `startThreadWithReply(groupId, rootMessageId, text)`. Balasan berikutnya memakai `replyInThread(groupId, threadId, text)`. Keduanya menggunakan transaksi supaya perubahan penghitung dan daftar pengikut tetap atomik.

### Server

Impor langsung dari `src/features/threads/threadModel.ts` agar modul Firebase client tidak ikut dimuat. Server wajib memvalidasi identitas, keanggotaan, sanksi, audience, dan relasi pertanyaan dengan jawaban sebelum menulis via Admin SDK. Gunakan sentinel waktu yang sama untuk jawaban baru dan utas.

```ts
const now = FieldValue.serverTimestamp()
const data = buildThreadDoc({
  groupId,
  rootMessageId: answerRef.id,
  rootCreatedAt: now,
  contextMessageId: questionId,
  kind: 'glooai',
  createdBy: callerUid,
  text: answer.text,
  audience: answer.audience,
}, { now })
batch.create(answerRef, { ...answer, createdAt: now })
batch.create(threadRef, data) // threadRef.id === answerRef.id
await batch.commit()
```

Model menghasilkan data tanpa `id`. Untuk pembaruan dari server, hitung `buildReplyUpdate(thread, reply, { now })` dari snapshot transaksi terbaru.

### Konteks agen

```ts
const { root, context, replies } = await getThreadContextForAgent(
  groupId, threadId, { limit: 20 },
)
```

Fungsi ini berjalan dengan sesi klien. Hasil berisi id, pengirim, dan teks induk, pertanyaan asal jika tersedia, serta balasan terbaru dari utas itu dalam urutan kronologis. Pesan terhapus, langkah internal agen, dan pesan di luar audience dikecualikan. Periksa persetujuan pemrosesan AI sebelum meneruskan konteks. Server perlu memvalidasi ulang akses sebelum menggunakan data.

## Titik sambung untuk B dan Prompt 5.2

- Pasang `useThreadsForChat(groupId, messages[0]?.createdAt)` sekali di tingkat daftar. Bagikan Map melalui konteks agar setiap `messageFooter` bisa membacanya. Slot B sekarang hanya menerima pesan per baris. Diperlukan akses ke rentang pesan dan tempat untuk memasang provider bersama.
- Pakai slot `messageActions` untuk Balas di utas dan `headerThreads` untuk daftar. Saat memeriksa pesan dari dalam utas, sertakan `threadId` pada input `canStartThread`. Service hanya mencari induk di chat utama.
- `useThread` mengembalikan `thread`, `loading`, dan `error`. `useThreadMessages` memuat 50 balasan terakhir. `loadMore()` memperbesar jendela listener sebanyak 50, sehingga data lama dibaca ulang.
- `useGroupThreads(groupId, { filter: 'following', status: 'active', cursor })` menggunakan urutan waktu pembuatan dan ID menurun. Kirim baris terakhir halaman sebelumnya sebagai cursor. `useFollowedThreads()` menyediakan utas lintas grup untuk 5.1B.
- Untuk 5.1B, koordinasikan penanda baca ketika chat terlihat dan sumber uid pengirim terakhir grup. Dokumen grup baru menyediakan `lastActivityAt`.

## Verifikasi dan batasan

Jalankan `npm run check`. Untuk DEV gunakan `VITE_USE_MOCK_AUTH=true`, `VITE_USE_MOCK_DATA=true`, dan `VITE_MOCK_USER=adult` atau `student`. Data contoh di memori diatur ulang saat halaman dimuat ulang.

| Grup | Induk | Contoh |
| --- | --- | --- |
| g-react-dasar | react-answer | GlooAI, kedua akun |
| g-basis-data | g-basis-data-m07 | Anggota, dewasa |
| g-utbk-saintek | g-utbk-saintek-m09 | Selesai, pelajar |

Pertanyaan dan jawaban GlooAI contoh hanya tersedia di data utas sampai B menghubungkan sumber chat. Mock memublikasikan perubahan langsung dan tidak menyimulasikan commit atau pembatalan WriteBatch eksternal.

Pengujian lokal tambahan menggunakan Chrome headless untuk kelima hook dan Firestore Emulator untuk transaksi serta batch dengan rules dinonaktifkan pada konteks pengujian. Pengujian ini tidak membuktikan izin akses produksi.

**Sebelum mengaktifkan Firestore**, Prompt 5.7 perlu meninjau path lama `utas`, mengatur akses `threads` dan balasan, memeriksa keanggotaan serta audience, membatasi pembuatan utas otomatis dan mencegah penimpaan, memvalidasi pasangan balasan dan metadata, serta menguji koleksi lintas grup setelah anggota keluar. Siapkan indeks untuk filter audience, waktu, status, pengikut dan collection group. Rules saat ini belum mengizinkan operasi pada path baru.
