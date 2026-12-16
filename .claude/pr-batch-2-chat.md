# Batch 2 (Prompt 2.4) — Chat Grup realtime

Di `/grup/:grupId/chat`, anggota bisa berkirim pesan, membaca riwayat tanpa kehilangan posisi gulir, dan melihat perubahan moderasi. Branch `batch-2-grup` juga memuat Jelajah, Detail dan Buat Grup. Lihat draf Prompt 2.2 dan 2.3 bila perubahan tersebut masuk PR yang sama.

## Perubahan dan keputusan

- Chat berlangganan setelah keanggotaan terkonfirmasi. Query pesan dan pin memakai `where('audience', 'in', ['all', mode])`. Riwayat memakai `limitToLast(50)` dan `endBefore(createdAt, id)` agar pesan dengan waktu identik tetap terbaca. Listener dilepas ketika akses hilang atau layar ditutup.
- Teks menggunakan tautan HTTP/HTTPS, tanggal dan jam WIB, serta nama dan avatar dari data anggota. Pesan baru menyimpan salinan nama dan foto saat dikirim. Pesan lama tanpa salinan menampilkan “Mantan anggota” jika pengirim sudah keluar.
- Satu batch menulis pesan dan `lastActivityAt` memakai waktu server. Pesan lokal memakai estimasi waktu, ID tetap saat dicoba ulang, dan jeda kirim satu detik. Pengiriman offline diuji dengan tab tetap terbuka. Draf gagal hanya tersimpan di layar aktif.
- Anggota biasa tidak dapat menyunting atau menghapus pesan terkirim, termasuk pesan sendiri. Tombol Hapus untuk pesan gagal hanya membuang draf lokal. Admin dan pemilik dapat menyematkan maksimal tiga pesan atau menghapus pesan setelah konfirmasi. Transaksi menjaga konsistensi flag `pinned` dan daftar ID di `groups/{id}/meta/pins`.
- Commit `shared:` mencakup tipe identitas pengirim, referensi metadata pin, dan layout layar penuh responsif. Tampilan berfokus pada fungsi. Di tablet dan desktop chat masih memakai satu kolom tanpa panel daftar percakapan di samping.
- Blokir sudah memiliki baris yang dapat dibuka. Data blokir dan aksi Laporkan menunggu Prompt 2.6.

## Menambahkan fitur tanpa mengubah inti chat

Vite memuat setiap modul `src/features/<fitur>/chatExtensions/*.ts` saat layar diimpor. Letakkan komponen di file `.tsx` dan daftarkan lewat `register.ts`. Gunakan satu komponen per jenis pesan atau slot. Hanya `text` yang aktif sekarang. Jenis lain menampilkan “Pesan ini belum didukung di versi ini”.

Contoh untuk A di `src/features/sessions/chatExtensions/register.ts` untuk Batch 3.

```ts
import { registerMessageRenderer } from '../../groups/chat/messageRenderers'
import { registerChatSlot } from '../../groups/chat/chatSlots'
import { SessionCard, SessionInfo } from './SessionComponents'

registerMessageRenderer('session', SessionCard)
registerChatSlot('headerSession', SessionInfo)
```

Komponen `SessionCard` menerima `RendererProps<'session'>` dengan `message.sessionId`, `group`, dan `member`. Tipe tombol tersedia di `src/features/groups/chat/chatTypes.ts` melalui `ChatSlots['headerSession']`. Untuk utas di Batch 5, daftarkan `headerThreads` untuk daftar utas, `messageFooter` untuk jumlah balasan, atau `messageActions` untuk menu. Dua slot pesan juga menerima `message`. Slot menu mendapatkan `close()`.

Contoh untuk Batch 4 di `src/features/glooai/chatExtensions/register.ts`.

```ts
import { registerMessageRenderer } from '../../groups/chat/messageRenderers'
import { registerChatSlot } from '../../groups/chat/chatSlots'
import { AssistantReply, AssistantButton } from './AssistantComponents'

registerMessageRenderer('glooai', AssistantReply)
registerChatSlot('composerAI', AssistantButton)
```

`ChatSlots['composerAI']` menerima `group`, `member`, dan `insertText(text)` untuk menambah teks ke draf. Gunakan tombol bertipe `button` agar klik tidak mengirim formulir. Slot `composerAttachment` disediakan untuk usulan ketemuan.

## Verifikasi

- `npm run check` lulus, termasuk typecheck, lint, 275 tes dan build. Vite masih memperingatkan ukuran bundel utama di atas 500 kB.
- Uji antarmuka terotomasi memakai dua proses Chrome dan Firestore Emulator lokal dengan aturan terbuka untuk data uji. Akun dewasa sebagai pemilik dan akun pelajar sebagai anggota membuka grup yang sama dengan 125 pesan awal. Layar diuji pada 390×844, 834×1112 dan 1280×800 dalam mode terang dan gelap. Font eksternal tidak dapat dimuat di lingkungan uji.
- Kirim dengan Enter dan buat baris baru dengan Shift+Enter. Pesan diterima di browser kedua dalam 384 ms pada uji terakhir. Pastikan konten khusus audiens lain tidak terlihat.
- Gulir ke atas dari 50 ke 100 pesan. Posisi pesan acuan bergeser kurang dari 1 px. Saat membaca riwayat, terima pesan dan tekan “Pesan baru” untuk kembali ke bawah.
- Simulasikan offline pada browser, kirim, cek status mengirim, lalu pulihkan koneksi. Pesan diterima akun kedua. Simulasi kegagalan kirim terpisah juga berhasil dipulihkan dengan Kirim ulang.
- Cek pin, hapus pesan terbaru dan pesan yang keluar dari 50 terbaru, tekan lama, tutup menu dengan Escape, serta pastikan anggota biasa tidak punya menu hapus. Bisukan anggota sampai batas waktu dan cek kolom kirim kembali. Cabut keanggotaan saat chat terbuka dan cek riwayat menghilang.

## Sebelum produksi

- Aturan Firestore saat ini masih memakai `uid` dan `jenis`, serta membatasi pembaruan grup ke admin. Perlu kesepakatan dan uji rules untuk `senderId`, `type`, batas audiens, sanksi, perubahan `lastActivityAt`, akses catatan, pin dan moderasi. Rules tidak diubah di sini. Uji emulator di atas hanya menguji fungsi aplikasi.
- Periksa indeks untuk kueri audiens dengan waktu dan pin di proyek tujuan. Jika ada pesan lama yang disematkan, isi metadata pin yang sesuai sebelum mengaktifkan moderasi baru.
