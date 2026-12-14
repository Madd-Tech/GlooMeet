# GlooMeet: konvensi proyek

Aplikasi grup belajar untuk usia 16+ (pelajar SMA/SMK, mahasiswa, umum): grup belajar, chat real-time, sesi belajar online (link Google Meet), asisten AI **GlooAI** dengan kartu persetujuan (Setujui/Ubah/Batal), Jalur Belajar (video YouTube + ringkasan + kuis), dashboard aktivitas, dan afinitas (10 sesi bersama). Semua sesi belajar online. Mobile-first (frame 390×844), mode terang dan gelap.

Acuan desain: prototipe "GlooMeet — Prototipe" (artifact claude.ai `LFNw32JDBV4zuogYPGhLLB`). Bila prompt/tiket bertentangan dengan prototipe, **prototipe yang diikuti**; catat perbedaannya di deskripsi PR.

## Stack

React 19 + Vite + TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`, tanpa `tailwind.config`), react-router 7, Firebase (Auth email/password + Google, Firestore), ikon `lucide-react`. Server AI: **Vercel Functions + Vercel AI SDK + Gemini**, hosting Vercel. Kunci API AI hanya di server, tidak pernah di klien.

## Perintah

```bash
npm run dev        # server dev, http://localhost:5173 (pratinjau komponen: /dev/ui)
npm run typecheck  # tsc -b
npm run lint       # eslint
npm run test       # vitest run (unit test fungsi murni, file *.test.ts di sebelah kodenya)
npm run build      # tsc -b && vite build
npm run check      # typecheck + lint + test + build; wajib lolos sebelum membuka PR
```

## Struktur folder

```
src/
  components/
    ui/          Komponen dasar: Button, IconButton, Card, Sheet, Chip, Avatar, Input, Textarea, Checkbox, Switch [bersama]
    layout/      AppLayout, FullScreenLayout, BottomNav, PageHeader, navItems                    [bersama]
    <domain>/    Komponen khusus satu fitur, mis. components/chat/MessageBubble.tsx
  features/
    auth/        AuthProvider, useAuth, useIsLimitedMode, AuthGuard, userService, mode dummy (impor dari index)
  hooks/         Hook bersama (useTheme)
  lib/
    accountRules.ts  Aturan akun pelajar/dewasa: usia, mode akun, siapa boleh DM/sesi 1:1/terlihat
    cn.ts        Gabung className (clsx + tailwind-merge)
    date.ts      Format tanggal WIB: formatTanggal, formatJam, formatRentangSesi, formatRelatif, formatDurasi, toDate, dayKey
    firebase.ts  app, auth, db
    firestore/   paths.ts (nama koleksi + pembuat ref bertipe), converter.ts
  pages/<area>/  Satu file per layar (nama file Bahasa Indonesia sesuai prototipe)
  pages/dev/     Halaman khusus development
  styles/        tokens.css, components.css, kerangka.css (sementara)                           [bersama]
  types/         Tipe data per domain + index.ts                                                 [bersama]
  router.tsx
```

**[bersama]** = `src/components/ui`, `src/components/layout`, `src/styles`, `src/types` hanya diubah lewat kesepakatan berdua. Kalau batchmu butuh perubahan di sana, buat commit terpisah dengan judul `shared:` dan sebutkan di deskripsi PR. Jangan menambal di halaman sendiri.

## Aturan UI

- **Pakai token, jangan hex.** Warna, radius, bayangan, dan teks hanya lewat kelas token: `bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-pill text-pill-ink`, `bg-acc text-acc-ink`, `rounded-card`, `shadow-soft`, `text-body`, dst. Daftar lengkap ada di `src/styles/tokens.css` dan bisa dilihat di `/dev/ui`. Warna bawaan Tailwind (`bg-red-500` dll.) sengaja dimatikan.
- **Pakai komponen dari `src/components/ui`.** Jangan membuat tombol, kartu, input, chip, avatar, atau dialog sendiri. Impor dari `components/ui` (index). Butuh varian baru → usulkan perubahan bersama.
- Oranye `--acc` untuk aksen, ikon, dan isian; **bukan untuk teks** di atas latar terang (kontras kurang). Oranye juga penanda GlooAI.
- Skala teks: `text-micro` 11, `text-caption` 12,5, `text-label` 13, `text-small` 14, `text-body` 15, `text-lead` 16, `text-title` 17, `text-h2` 20, `text-h1` 26, `text-display` 32. Font: Poppins (`font-sans`, `font-display`).
- Jarak memakai skala Tailwind 4px (`p-1` = 4px, `gap-2` = 8px). Padding horizontal halaman standar `px-4` (16px).
- Lapisan: `z-(--z-nav)`, `z-(--z-overlay)`, `z-(--z-toast)`. Durasi: `duration-(--dur-fast|base|slow)`, easing `ease-standard` / `ease-emphasized`.
- Gabungkan className dengan `cn()`; `className` dari luar menang atas default komponen.
- Ikon: `lucide-react`, selalu `aria-hidden` bila ada teks/label di dekatnya.
- Efek tekan: kelas `press`. Angka sejajar: kelas `num`.

## Aksesibilitas (wajib)

- Target sentuh minimal 44×44 px. Tombol ikon pakai `IconButton` (wajib `label`).
- Fokus keyboard harus terlihat (global `:focus-visible` sudah ada; jangan dihapus dengan `outline-none` tanpa pengganti).
- Setiap input punya label yang terlihat; placeholder hanya contoh.
- Animasi harus mati saat `prefers-reduced-motion` (aturan global sudah ada; jangan menimpanya dengan `!important`).
- Dialog/sheet selalu memakai `Sheet` (sudah menangani fokus, Escape, backdrop, dan kunci scroll).

## Routing & layout

- `router.tsx` punya dua grup bersarang: **FullScreenLayout** (tanpa bottom nav: auth, onboarding, chat grup, chat pribadi, pelajaran, sesi berlangsung, 404) dan **AppLayout** (dengan bottom nav). Memindahkan halaman antar-layout = memindahkan route-nya ke grup lain, bukan if-else per path.
- Akses route diatur `AuthGuard` (layout route, `src/features/auth`): `guest` (Masuk/Daftar), `verifyEmail`, `onboarding`, `app`. Route yang boleh dibuka akun belum verifikasi diberi `handle: { allowLimitedMode: true }`; di halamannya pakai `useIsLimitedMode()` untuk menyembunyikan aksi tulis. Status user selalu dari `useAuth()`, jangan memanggil Firebase Auth langsung di halaman.
- Tab utama (urutan prototipe): Jadwal `/jadwal` · Pesan `/pesan` · GlooAI `/glooai` · Belajar `/belajar` · Profil `/profil`. Definisi di `components/layout/navItems.ts`.
- Setiap halaman memakai `PageHeader` (`back` untuk halaman turunan, `actions` untuk tombol kanan).
- Path URL dalam Bahasa Indonesia (`/grup/:grupId/pengaturan`), mengikuti router yang ada.

## Data & Firestore

- Tipe dokumen ada di `src/types` (impor dari `src/types`). Field tanggal = `Timestamp` Firestore; tampilkan selalu lewat `lib/date.ts` (zona Asia/Jakarta).
- Jangan menulis nama koleksi sebagai string di halaman. Pakai pembuat ref dari `lib/firestore/paths.ts`, mis. `groupMessages(groupId)`, `sessionAttendance(sessionId, uid)`. Ref sudah memakai `converter<T>()` (id disisipkan saat baca; `id` dan `undefined` dibuang saat tulis).
- Id pasangan: `affinityId(a, b)` dan `chatId(a, b)` selalu mengurutkan uid.
- Field bertanda "ditulis server" di JSDoc tipe (mis. `accountMode`, `memberCount`, `isValid`, statistik, afinitas) **tidak boleh** ditulis dari klien.
- Waktu kejadian (check-in, pesan) memakai `serverTimestamp()`, bukan jam perangkat.
- Rahasia di `.env.local` (lihat `.env.example`); jangan commit `.env*`. Security rules dan konfigurasi Vercel tidak diubah tanpa kesepakatan.

## Penamaan

- Nama file komponen PascalCase (`MessageBubble.tsx`); hook `useXxx.ts`; helper camelCase.
- Tipe, field, variabel, dan fungsi dalam **Bahasa Inggris camelCase**, kecuali nama tool GlooAI yang sudah ditetapkan (`bacaPesanTerakhir`, `jadwalkanSesi`, ...) dan fungsi format tanggal di `lib/date.ts`.
- Semua teks yang tampil ke pengguna dalam **Bahasa Indonesia**, santai tapi sopan, memakai "kamu". Label tombol diawali kata kerja ("Buat grup", "Simpan perubahan"), bukan "OK"/"Submit".

## Alur kerja

- Satu batch = satu branch (`batch-N-nama`) dengan PR ke `main`. Commit kecil per bagian.
- Kalau data/fitur dari batch lain belum siap, pakai **data dummy** di dalam batchmu (mis. `src/pages/<area>/dummy.ts`) yang mengikuti tipe di `src/types`, supaya penggantian ke Firestore cukup mengganti sumber data.
- Sebelum PR: `npm run check` lolos, cek layar di mode terang dan gelap, cek dengan keyboard.
- Deskripsi PR: apa yang dibuat, keputusan yang diambil, perbedaan dari prototipe, dan TODO.
