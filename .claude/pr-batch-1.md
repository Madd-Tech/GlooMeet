# Batch 1 (bagian 1): fondasi auth

Branch `batch-1-auth`, dibuat dari `batch-0-fondasi`. Isinya fondasi auth yang akan dipakai Batch 2 (grup + chat). PR ini **belum** berisi layar Masuk, Daftar, Cek Email, atau Onboarding; keempatnya masih placeholder.

## Yang dibuat

- `src/features/auth/`
  - `AuthProvider`: dipasang sebagai root route.
  - `useAuth()` dan `useIsLimitedMode()`.
  - `AuthGuard`: layout route.
  - `authLogic.ts`: status dan redirect sebagai fungsi murni.
  - `userService.ts`.
  - Mode dummy: `mockUsers.ts` dan badge.
  - `LoadingScreen`.
- `src/lib/accountRules.ts`: aturan akun pelajar/dewasa.
- Unit test (Vitest, environment node): `accountRules`, `authLogic`, `mockUsers`. Total 51 tes.
- `router.tsx`: AuthProvider jadi root route, dan setiap kelompok route punya guard. `/` sekarang diarahkan ke `/jadwal`.
- `.env.example`: tambah `VITE_USE_MOCK_AUTH` dan `VITE_MOCK_USER`. `vite-env.d.ts` ikut diberi tipe.
- `npm run test` baru. `npm run check` sekarang menjalankan typecheck + lint + **test** + build.
- CLAUDE.md diperbarui: struktur folder, perintah, dan aturan AuthGuard.

Tidak ada perubahan di `src/components/ui`, `src/styles`, `src/types`, atau security rules.

## Cara pakai untuk Batch 2

### `useAuth()`

```tsx
import { useAuth } from '../../features/auth'

const { status, profile, firebaseUser, loading, refreshUser, logout } = useAuth()
```

- `status` bernilai `'loading' | 'signedOut' | 'unverified' | 'needsOnboarding' | 'ready'`.
- Halaman di bawah `AuthGuard kind="app"` hanya dirender saat `ready`, atau `unverified` di route mode terbatas. Jadi halaman tidak perlu mengecek login sendiri.
- `profile` (`UserProfile`) mengikuti Firestore secara real-time.
  - Pakai `profile.uid` untuk uid.
  - `firebaseUser` hanya untuk keperluan Firebase Auth.
- `logout()` melepas listener, keluar, lalu mengarahkan ke `/masuk`.

### Mode terbatas: `useIsLimitedMode()`

Akun yang sudah daftar tapi emailnya belum diverifikasi hanya boleh membuka **Jelajah grup** (`/grup`) dan **Detail grup** (`/grup/:grupId`), hanya baca. Route lain dialihkan ke Cek Email.

```tsx
const limited = useIsLimitedMode()
{!limited && <Button>Gabung grup</Button>}
```

Yang perlu dilakukan di halaman grup:
- Sembunyikan tombol gabung, chat, buat sesi, dan aksi tulis lainnya.
- Di Detail grup, tampilkan **hanya grup `visibility: 'public'`**. Guard tidak tahu apakah sebuah grup publik, jadi pemeriksaan ini tugas halaman, dan akhirnya juga tugas security rules.
- Untuk membuka route lain di mode terbatas, tambahkan `handle: { allowLimitedMode: true }` pada route-nya di `router.tsx`.

### Helper akun pelajar: `src/lib/accountRules.ts`

```ts
import { canDirectMessage, canSeeInPeopleSearch, isStudent } from '../../lib/accountRules'
```

| Fungsi | Aturan |
|---|---|
| `isStudent(p)`, `isAdult(p)` | membaca `accountMode` |
| `ageFromBirthDate(birthDate, now?)` | usia penuh menurut tanggal **WIB**; bertambah pukul 00.00 WIB di hari ulang tahun; lahir 29 Feb → 1 Maret |
| `accountModeFromAge(age)` | `< 16` → `'rejected'`, 16–17 → `'student'`, 18+ → `'adult'` |
| `canDirectMessage(a, b)` | hanya mode yang sama |
| `canOneOnOneSession(a, b)` | hanya mode yang sama |
| `canSeeInPeopleSearch(viewer, target)` | mode sama, `target.privacy.discoverable`, dan bukan diri sendiri |
| `canSeeMeetupProposal(viewer, senderMode)` | hanya bila mode viewer = mode pengirim |

Semua fungsi `can*` mengembalikan `false` bila mode salah satu pihak belum diketahui (profil `null`, atau `accountMode` belum ditulis server). Jadi aman dipakai tanpa cek `null` tambahan.

### Mode dummy

Tambahkan ke `.env.local`:

```
VITE_USE_MOCK_AUTH=true
VITE_MOCK_USER=student   # atau adult (default)
```

Setelah itu restart `npm run dev`.

- App langsung terbuka di `/jadwal` sebagai user contoh dengan status `ready`.
  - Dewasa: **Rizky Pratama**, 21 th.
  - Pelajar: **Nabila Putri**, 17 th, persetujuan orang tua sudah `approved`.
- Firebase Auth tidak dipanggil dan listener profil tidak dipasang.
- Badge "Mode dummy · Dewasa/Pelajar" tampil di pojok kiri atas.
- `logout()` mengubah status menjadi `signedOut`. Muat ulang halaman untuk masuk lagi.
- Mode ini hanya aktif saat dev. Di build produksi, kode mock tidak ikut terbundel (sudah dicek di `dist/`).
- Catatan: `lib/firebase.ts` tetap menjalankan `initializeApp`/`getAuth` saat diimpor, jadi konfigurasi Firebase di `.env.local` tetap dibutuhkan.

### `userService`

- `getUserProfile(uid)`, `createUserProfile(uid, data)`, `updateUserProfile(uid, partial)`.
- `createUserProfile` dijalankan dalam transaksi dan gagal kalau profil sudah ada. `createdAt` memakai `serverTimestamp()`.
- Kedua fungsi tulis membuang field server (`accountMode`, `parentConsentStatus`) dan field tetap (`uid`, `birthDate`, `createdAt`).
- Field bertingkat seperti `privacy` dan `consents` diganti utuh.

## Aturan guard

| status ↓ / route → | masuk, daftar | cek-email | onboarding | halaman app | `/grup`, `/grup/:id` |
|---|---|---|---|---|---|
| loading | spinner (muncul setelah 300 ms) | spinner | spinner | spinner | spinner |
| signedOut | ✓ | → masuk | → masuk | → masuk (+`from`) | → masuk (+`from`) |
| unverified | → cek-email | ✓ | → cek-email | → cek-email | ✓ terbatas |
| needsOnboarding | → onboarding | → onboarding | ✓ | → onboarding | → onboarding |
| ready | → `from` / `/jadwal` | → `/jadwal` | → `from` / `/jadwal` | ✓ | ✓ |

- Tujuan asal disimpan di `location.state.from`. Nilai ini dibawa melewati Masuk, Cek Email, dan Onboarding.
- `readRedirectFrom(state)` menolak URL luar dan path layar auth.
- Lupa password dan 404 terbuka untuk semua status.

## Keputusan yang diambil

- **"Beranda" = `/jadwal`.** Prototipe tidak punya layar Beranda; tab pertamanya adalah Jadwal.
- Untuk halaman app, guard dipasang **di luar** `AppLayout` supaya bottom nav tidak tampil saat memuat atau dialihkan. Route mode terbatas ditandai lewat `handle`, jadi `AppLayout` tetap satu.
- `refreshUser()` memanggil `reload()` lalu `getIdToken(true)`, supaya klaim `email_verified` di security rules ikut segar. Kalau email baru saja terverifikasi, listener profil dipasang ulang karena listener lama mungkin sudah ditolak rules.
- Kalau `onSnapshot` profil gagal, profil dianggap belum ada (status tidak macet di `loading`), dan error-nya ditulis ke console.
- Vitest dipakai dengan environment node, tanpa jsdom. Yang diuji hanya fungsi murni; komponen dan guard belum diuji secara rendering.

## Verifikasi

- `npm run check` lolos: typecheck, lint, 51 tes, dan build.
- Mode dummy `adult` dan `student`: `/` → `/jadwal` dengan badge yang sesuai. `/masuk` dan `/onboarding` dialihkan ke `/jadwal`. Tidak ada error di console.
- Mode asli tanpa login:
  - `/` → `/masuk`.
  - `/grup/abc?tab=sesi` → `/masuk` dengan `state.from = '/grup/abc?tab=sesi'`.
  - `/cek-email` → `/masuk`.
  - `/lupa-password` tetap terbuka.
- **Belum diuji di browser:** alur `unverified`, `needsOnboarding`, dan `ready` dengan akun Firebase asli, karena layar Masuk/Daftar belum ada. Logikanya sudah tercakup unit test `resolveGuard`/`deriveAuthStatus`.

## TODO untuk dicek berdua

- [ ] **Siapa yang menulis `accountMode` dan `parentConsentStatus`?** Usul: Vercel Function saat daftar, menghitung dari `birthDate` dengan `accountRules`. Sampai field ini ditulis, semua `can*` bernilai `false`.
- [ ] **Security rules** (tidak diubah di PR ini) perlu menjamin hal-hal berikut:
  - Klien tidak bisa menulis field server.
  - `users/{uid}` hanya bisa di-create sekali.
  - Grup privat tidak bisa dibaca akun yang belum verifikasi.
- [ ] **`emailVerified` di profil** belum disinkronkan dari Firebase Auth. Status memakai `firebaseUser.emailVerified` sebagai sumber kebenaran.
- [ ] **Ukuran bundle 927 kB** (peringatan Vite > 500 kB). SDK Firebase Auth + Firestore baru sekarang ikut terbundel. Nanti perlu code-splitting per route (`lazy`).
- [ ] Placeholder Masuk masih punya link "Masuk (lanjut ke Jadwal)". Saat tidak login, link itu sekarang kembali ke Masuk; diganti di bagian layar auth.
- [ ] Bottom nav tetap tampil di mode terbatas. Mengetuk tab lain mengarahkan ke Cek Email. Perlu disembunyikan?
- [ ] Branch `main` belum ada, jadi PR ini menunggu `main` dibuat (atau sementara diarahkan ke `batch-0-fondasi`).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
