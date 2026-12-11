# Batch 0: Fondasi bersama

Fondasi yang dipakai semua batch berikutnya: token desain, komponen UI dasar, layout + bottom nav, tipe data, helper, dan konvensi (`CLAUDE.md`).

## Yang dibuat

- **Token desain** (`src/styles/tokens.css`): warna terang/gelap dari blok "Palet baru" prototipe (krem `#F4F1EC`, oranye `#F97E1D`, gelap `#27242D`), radius, bayangan, skala teks, z-index, durasi/easing, font Poppins. Didaftarkan ke Tailwind v4 lewat `@theme inline` → `bg-surface`, `text-ink`, `rounded-card`, `shadow-soft`, `text-body`, `font-display`, dst. Warna bawaan Tailwind dimatikan supaya tidak ada warna di luar token.
- **Tema**: `useTheme()` mengikuti `prefers-color-scheme` sampai user memilih, disimpan di localStorage (try/catch). Skrip inline di `index.html` mencegah layar berkedip.
- **Komponen UI** (`src/components/ui`): Button, IconButton, Card (default/ticket, interaktif), Sheet, Chip, Avatar, Input/Textarea. Halaman **`/dev/ui`** (hanya saat dev) menampilkan semuanya dalam mode terang dan gelap berdampingan.
- **Layout** (`src/components/layout`): AppLayout + BottomNav 5 tab, FullScreenLayout, PageHeader. Router disusun ulang jadi route bersarang.
- **Tipe** (`src/types`): user, group, message (discriminated union), chat, session, stats, agent, moderation, notification, learning.
- **Helper** (`src/lib`): `cn()`, `date.ts` (format WIB), `firestore/paths.ts` (koleksi + ref bertipe, `affinityId`/`chatId`), `firestore/converter.ts`.
- **Docs**: `CLAUDE.md`, skrip `npm run typecheck` dan `npm run check`.
- **Dependency baru**: `clsx`, `tailwind-merge` (untuk `cn()`), `lucide-react` (ikon prototipe memang Lucide).

## Keputusan yang diambil

Prompt Batch 0 berbeda dari prototipe di empat hal. Disepakati **ikut prototipe**:

1. **Palet**: palet baru krem/oranye/gelap, bukan teal `#0E7C7B`. Nama token dari prompt tetap ada (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--inkbox`, `--teal-ink`, `--hl`, `--red`), ditambah `--acc`, `--pill`, `--pill-ink`.
2. **Font**: Poppins, bukan Unbounded/Manrope. `font-sans` dan `font-display` tetap dipisah supaya mudah diganti.
3. **Tab pertama**: "Jadwal" (`/jadwal`), bukan "Beranda".
4. **Branch**: `batch-0-fondasi`.

Keputusan lain:

- Layar penuh tanpa nav: auth, onboarding, chat grup, chat pribadi, pelajaran **dan** pelajaran selesai, sesi berlangsung, serta halaman 404. Check-in anggota dan setelah sesi tetap memakai nav.
- Ticket card memakai motif `.paper` prototipe dalam dua tone: `light` (kertas putih) dan `strong` (kertas `--pill`).
- Avatar fallback tidak memakai oranye, karena oranye dipakai sebagai penanda GlooAI.
- Sheet memulihkan fokus ke pemicu lewat microtask. Kalau dipanggil langsung di cleanup, fokusnya ditimpa kembali oleh React saat commit.
- `/dev/ui` didaftarkan lewat `import.meta.env.DEV` + lazy route, sehingga tidak ada di build produksi (sudah dicek di `dist/`).

## Verifikasi

- `npm run check` (typecheck + lint + build) lolos.
- `/dev/ui` dicek di 800px dan 375px, mode terang dan gelap. Sheet diuji dengan keyboard: fokus masuk, Tab/Shift+Tab berputar di dalam, Escape menutup, fokus kembali ke pemicu, klik backdrop menutup, scroll body terkunci lalu dilepas.
- 18 route dicek: bottom nav muncul dengan `aria-current` yang benar di tab dan halaman turunannya, dan tersembunyi di semua layar penuh.

## TODO untuk dicek berdua

- [ ] **Motif tiket di mode gelap** (`--paper*`, `--paper-strong-*` di tokens.css): prototipe tidak menimpanya di palet baru (masih teal lama), jadi nilainya saya turunkan sendiri.
- [ ] **Nilai enum yang saya isi sendiri** (tidak ada di spesifikasi): `ConsentType`, `ReportCategory`/`ReportAction`/`ReportStatus`, `AgentDecision`, `AgentToolCall`, field `Notification` (title/body/link), `GroupJoinRequest.message/decidedBy`, `GroupTargetLevel` (+`mixed`), `PollMessage.multiple/closesAt`.
- [ ] `learning.ts` masih bentuk awal; pemilik Batch 6 boleh menyesuaikan.
- [ ] Warna status online di Avatar = oranye (palet tidak punya hijau). OK?
- [ ] Branch `main` belum ada di remote. Perlu dibuat dulu sebelum PR ini bisa diarahkan ke `main`.
- [ ] Git memperingatkan konversi LF→CRLF. Usul: tambah `.gitattributes` (`* text=auto eol=lf`) supaya diff kita berdua tidak berisik.
- [ ] Prettier terpasang tapi belum ada konfigurasi. Kode baru mengikuti gaya yang sudah ada (kutip tunggal, tanpa titik koma).
- [ ] Label "Unauthorized" di pojok kiri bawah saat `npm run dev` berasal dari plugin Vite DevTools yang sudah ada di `vite.config.ts`, bukan dari aplikasi.
- [ ] `.claude/launch.json` (konfigurasi dev server untuk Claude Code) belum di-commit. Mau ikut di-commit?

🤖 Generated with [Claude Code](https://claude.com/claude-code)
