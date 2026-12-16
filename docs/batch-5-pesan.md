# Batch 5.1B — Permintaan pesan, chat pribadi, notifikasi dan status baca

## Draf PR ke Madd

Melengkapi fondasi Batch 5 setelah PR #14. Tidak ada layar atau route baru. Perbandingan visual dengan prototipe dilanjutkan di tahap UI. Commit `shared:` menambah snapshot identitas di ChatRequest dan Chat, kuota harian, pemisahan notifikasi tersimpan dan turunan, ReadMarker serta referensi Firestore. Field teks dan link pada notifikasi lama tidak dipakai API baru. Helper lama tetap ada.

## Integrasi B

### Permintaan dari sarankanTemanBelajar

Impor dari `src/features/directMessages` di klien. Jalankan pengecekan dengan identitas pengguna aktif, kemudian kirim setelah pengguna mengonfirmasi.

```ts
const result = await getChatRequestEligibility(toUid, { originGroupId })
if (result.status === 'ok') {
  await sendChatRequest({ toUid, originGroupId, reason })
}
```

Hasil juga menyediakan `sharedGroups`, `remaining` dan `retryAt` (Date atau null, tampilkan lewat helper WIB). Identitas target berasal dari dokumen anggota grup. Pengguna perlu satu grup bersama dengan mode akun yang sama. Permintaan diperiksa kembali dalam transaksi yang menyimpan dokumen berarah, kuota dan notifikasi. Pembatalan tidak mengembalikan kuota. Penolakan memulai masa tunggu tujuh hari, tanpa pemberitahuan kepada pengirim.

`acceptChatRequest(fromUid)` menghasilkan ID chat terurut. Chat baru memakai waktu penerimaan sebagai lastMessageAt dan tidak menambah badge sebelum ada pesan. `sendDirectMessage(chatId, text)` menulis pesan dan preview bersamaan. `useChat` menyediakan status blocked. `useChatMessages` hanya aktif setelah keanggotaan percakapan diperiksa. Jangan memberikan akses tambahan ke moderator.

### Notifikasi GlooAI dan afinitas

Impor dari `src/features/notifications`. Contoh untuk batch klien yang juga menulis kartu persetujuan, bila diizinkan Rules.

```ts
await notifyMany(adminUids, {
  type: 'approval_pending',
  ref: { groupId },
}, batch)
await batch.commit()
```

`notify(toUid, input, batch?)` menerima satu tujuan. Tanpa batch, fungsi melakukan commit sendiri. Maksimal 100 penerima. Pemanggil tidak bisa memberikan teks, tautan, UID pengirim atau status baca. Batch 6 sudah memiliki renderer untuk `affinity_progress` dan `affinity_special`. Pemberitahuan afinitas harus berasal dari proses tepercaya. API ini menggunakan sesi klien dan WriteBatch SDK web. Jika B menulis lewat Admin SDK, validasi aktor dan otorisasi harus dilakukan di server.

Tambahkan sumber turunan di `notificationSources.ts`, renderer di `notificationRenderers.ts` dan satu pemanggilan hook statis di `useNotifications`. Gunakan ID stabil dan waktu aktivitas. `useNotifications()` mengembalikan items, loading dan error. Tiap item memiliki icon, text, to, read, derived serta action opsional. `markNotificationRead(id)` mengenali awalan session, thread dan join untuk item turunan. `markAllRead()` menandai dokumen pribadi dan menyimpan batas waktu `derived:all` agar aktivitas sesudahnya muncul lagi. Hapus hanya notifikasi sudah dibaca dengan `deleteMyReadNotificationsOlderThan(days)`.

### Titik sambung grup

- Panggil `useMarkReadOnView(key, lastActivityAt)` dari chat atau detail utas yang sedang terlihat. Kunci memakai `group:<groupId>`, `chat:<chatId>` atau `thread:<groupId>:<threadId>`. Listener marker dibagi semua hook per akun. Penulisan digabung selama 250 ms.
- `useInboxUnread()` menghitung percakapan dan permintaan masuk pending. Sementara ini badge grup membaca jendela 50 pesan terakhir per grup dari API B. Jika seluruh jendela disembunyikan, riwayat lebih lama tidak dihitung. Usulkan ringkasan aktivitas sesuai audience ke B untuk mengurangi listener. Chat pribadi mendengarkan seluruh riwayat pada tahap ini.
- B dapat menambahkan notify pada transaksi keputusan bergabung dan sanksi. Sumber permintaan bergabung untuk admin menggunakan watchPendingJoinRequests. Tidak ada perubahan pada fitur grup atau moderasi di PR ini.
- Untuk utas dan contoh integrasi server GlooAI lihat [panduan 5.1A](./batch-5-utas.md).

## Cara memeriksa

Jalankan `npm run check` atau `npm run test -- src/features/messaging src/features/directMessages --reporter=verbose`. Mode DEV memakai VITE_USE_MOCK_AUTH=true, VITE_USE_MOCK_DATA=true dan VITE_MOCK_USER=adult atau student. Data dummy hanya berada di memori. Muat ulang untuk mengulang skenario.

Setiap akun memiliki tiga chat, dua permintaan masuk, tiga status permintaan keluar, sembilan jenis notifikasi tersimpan, dan satu pengingat tambahan 40 menit dari jam simulasi. Anggota tambahan sintetis melengkapi data B di modul pesan. Akun pelajar dan dewasa dipisahkan. Chat terblokir contoh tidak mengubah daftar blokir permanen B. Pengujian tambahan dilakukan lewat Chrome headless dan proyek demo Firestore Emulator tanpa pemeriksaan Rules.

## TODO sebelum produksi

- Prompt 5.7 perlu mengatur akses peserta termasuk pembacaan dokumen yang belum ada, blokir dua arah, status akun, sanksi, transisi permintaan, batas hari WIB, cooldown, validasi batch atomik, kepemilikan marker, dan izin tiap jenis notifikasi. Klien hanya dapat membaca blokir miliknya sendiri. Blokir arah sebaliknya harus diperiksa Rules tanpa membocorkan identitas pemblokir.
- Gunakan `notifications/{uid}/items`, `readMarkers/{uid}/items`, `chatRequestQuotas/{uid}`, `chatRequests/{fromUid}_{toUid}` dan `chats/{chatId}/messages`. Audit dokumen lama sebelum mengaktifkan format baru. Tinjau indeks untuk participantIds + lastMessageAt dan fromUid/toUid + createdAt.
- Uji izin dengan emulator dan lakukan review bersama sebelum deploy. Rules saat ini belum mengizinkan seluruh operasi tersebut.
