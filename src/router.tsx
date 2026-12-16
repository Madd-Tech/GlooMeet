import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout, FullScreenLayout, type LayoutRouteHandle } from './components/layout'
import { AuthFrame } from './components/auth/AuthFrame'
import { AuthGuard, AuthProvider, HOME_PATH, type AuthRouteHandle } from './features/auth'
import NotFound from './pages/NotFound'
import Masuk from './pages/auth/Masuk'
import Daftar from './pages/auth/Daftar'
import CekEmail from './pages/auth/CekEmail'
import LupaPassword from './pages/auth/LupaPassword'
import Onboarding from './pages/auth/Onboarding'
import Jadwal from './pages/jadwal/Jadwal'
import JelajahGrup from './pages/grup/JelajahGrup'
import DetailGrup from './pages/grup/DetailGrup'
import BuatGrup from './pages/grup/BuatGrup'
import ChatGrup from './pages/grup/ChatGrup'
import DaftarUtas from './pages/grup/DaftarUtas'
import UtasGrup from './pages/grup/UtasGrup'
import PengaturanGrup from './pages/grup/PengaturanGrup'
import BuatSesi from './pages/sesi/BuatSesi'
import SesiBerlangsung from './pages/sesi/SesiBerlangsung'
import CheckInAnggota from './pages/sesi/CheckInAnggota'
import SetelahSesi from './pages/sesi/SetelahSesi'
import GlooAI from './pages/glooai/GlooAI'
import Pesan from './pages/pesan/Pesan'
import ChatPribadi from './pages/pesan/ChatPribadi'
import Permintaan from './pages/pesan/Permintaan'
import KirimPermintaan from './pages/pesan/KirimPermintaan'
import Belajar from './pages/belajar/Belajar'
import Jalur from './pages/belajar/Jalur'
import Pelajaran from './pages/belajar/Pelajaran'
import SelesaiPelajaran from './pages/belajar/SelesaiPelajaran'
import Profil from './pages/profil/Profil'
import ProfilOrang from './pages/profil/ProfilOrang'
import Afinitas from './pages/profil/Afinitas'
import Notifikasi from './pages/lainnya/Notifikasi'
import Pengaturan from './pages/lainnya/Pengaturan'
import HubungkanGoogle from './pages/lainnya/HubungkanGoogle'
import Moderasi from './pages/lainnya/Moderasi'
import TinjauLaporan from './pages/lainnya/moderasi/TinjauLaporan'
import Tentang from './pages/lainnya/Tentang'
import Syarat from './pages/lainnya/Syarat'
import Privasi from './pages/lainnya/Privasi'

const limited = { allowLimitedMode: true } satisfies AuthRouteHandle
/** Daftar + panel detail di tablet/desktop (lihat PageWidth). */
const workspace = { pageWidth: 'workspace' } satisfies LayoutRouteHandle
const wide = { pageWidth: 'wide' } satisfies LayoutRouteHandle

// Kerangka route GlooMeet, mengikuti daftar layar prototipe.
// Tur aplikasi = overlay di Jadwal (/jadwal?tur=1), bukan halaman sendiri.
//
// Root route = AuthProvider (butuh konteks router untuk logout).
//
// Layout dipilih lewat route bersarang:
// - FullScreenLayout: layar penuh tanpa bottom nav.
// - AppLayout: semua halaman lain, dengan navigasi 5 tab (nav bawah di mobile,
//   rail kiri di tablet/desktop). Lebar kolom tablet/desktop per route lewat
//   `handle: { pageWidth: PageWidth }`, default 'narrow'.
// Untuk memindahkan halaman antar-layout, pindahkan route-nya ke grup lain.
//
// Akses dipilih lewat AuthGuard (lihat resolveGuard di features/auth/authLogic.ts):
// - guest: hanya belum login (Masuk, Daftar)
// - verifyEmail: hanya belum verifikasi (Cek Email)
// - onboarding: hanya belum onboarding (Onboarding)
// - app: butuh status ready. Route dengan `handle: limited` juga terbuka untuk
//   akun yang belum verifikasi (mode terbatas, hanya baca).
// Lupa password, Syarat, Privasi, dan 404 terbuka untuk semua.
export const router = createBrowserRouter([
  {
    element: <AuthProvider />,
    children: [
      { index: true, element: <Navigate to={HOME_PATH} replace /> },
      {
        element: <FullScreenLayout wide />,
        children: [
          // Auth & onboarding
          {
            element: <AuthGuard kind="guest" />,
            children: [
              { path: 'masuk', element: <Masuk /> },
              { path: 'daftar', element: <Daftar /> },
            ],
          },
          {
            element: <AuthGuard kind="verifyEmail" />,
            children: [{ path: 'cek-email', element: <CekEmail /> }],
          },
          {
            element: <AuthGuard kind="onboarding" />,
            children: [{ path: 'onboarding', element: <AuthFrame panel="onboarding"><Onboarding /></AuthFrame> }],
          },
          { path: 'lupa-password', element: <LupaPassword /> },
        ],
      },
      {
        element: <FullScreenLayout />,
        children: [
          // Dokumen legal, dibuka dari Daftar
          { path: 'syarat', element: <Syarat /> },
          { path: 'privasi', element: <Privasi /> },
          {
            element: <AuthGuard kind="app" />,
            children: [
              // Percakapan
              { path: 'pesan/:chatId', element: <ChatPribadi /> },
              // Belajar & sesi yang butuh fokus penuh
              { path: 'belajar/pelajaran/:pelajaranId', element: <Pelajaran /> },
              { path: 'belajar/pelajaran/:pelajaranId/selesai', element: <SelesaiPelajaran /> },
              { path: 'sesi/:sesiId/berlangsung', element: <SesiBerlangsung /> },
            ],
          },
          { path: '*', element: <NotFound /> },
        ],
      },
      {
        // Guard di luar AppLayout supaya bottom nav tidak tampil saat memuat/dialihkan.
        element: <AuthGuard kind="app" />,
        children: [
          {
            element: <AppLayout />,
            children: [
              // 5 tab utama
              { path: 'jadwal', element: <Jadwal /> },
              { path: 'pesan', element: <Pesan /> },
              { path: 'glooai', element: <GlooAI /> },
              { path: 'belajar', element: <Belajar /> },
              { path: 'profil', element: <Profil /> },
              // Grup (Jelajah dan Detail juga terbuka di mode terbatas)
              { path: 'grup', element: <JelajahGrup />, handle: { ...limited, ...workspace } },
              { path: 'grup/:grupId/chat', element: <ChatGrup />, handle: { pageWidth: 'chat' } },
              // Terbuka untuk mode terbatas supaya halaman sendiri yang mengarahkan ke Jelajah dengan pesan.
              { path: 'grup/baru', element: <BuatGrup />, handle: { ...limited, ...workspace } },
              { path: 'grup/:grupId', element: <DetailGrup />, handle: { ...limited, ...workspace } },
              { path: 'grup/:grupId/utas', element: <DaftarUtas />, handle: { pageWidth: 'mid' } },
              { path: 'grup/:grupId/utas/:utasId', element: <UtasGrup />, handle: { pageWidth: 'chat' } },
              { path: 'grup/:grupId/pengaturan', element: <PengaturanGrup />, handle: workspace },
              // Sesi
              { path: 'sesi/baru', element: <BuatSesi /> },
              { path: 'sesi/:sesiId/edit', element: <BuatSesi /> },
              { path: 'sesi/:sesiId/check-in', element: <CheckInAnggota /> },
              { path: 'sesi/:sesiId/selesai', element: <SetelahSesi /> },
              // GlooAI, pesan, belajar, profil (turunan)
              { path: 'glooai/utas/:utasId', element: <GlooAI /> },
              { path: 'pesan/permintaan', element: <Permintaan /> },
              { path: 'pesan/permintaan/:userId', element: <KirimPermintaan /> },
              { path: 'belajar/jalur/:jalurId', element: <Jalur /> },
              { path: 'orang/:userId', element: <ProfilOrang /> },
              { path: 'afinitas/:userId', element: <Afinitas /> },
              // Lainnya
              { path: 'notifikasi', element: <Notifikasi /> },
              { path: 'pengaturan', element: <Pengaturan /> },
              { path: 'pengaturan/google', element: <HubungkanGoogle /> },
              { path: 'moderasi', element: <Moderasi />, handle: workspace },
              { path: 'moderasi/:laporanId', element: <TinjauLaporan />, handle: workspace },
              { path: 'tentang', element: <Tentang /> },
            ],
          },
        ],
      },
      // Halaman pratinjau komponen dan data grup, hanya saat development (dibuang dari build produksi).
      ...(import.meta.env.DEV
        ? [
            {
              path: 'dev/ui',
              lazy: () => import('./pages/dev/UiPreview').then((m) => ({ Component: m.default })),
            },
            {
              // Di dalam AppLayout supaya nav bawah/rail dan lebar 'wide' ikut terlihat.
              element: <AppLayout />,
              children: [
                {
                  path: 'dev/grup',
                  handle: wide,
                  lazy: () =>
                    import('./pages/dev/GroupsPreview').then((m) => ({ Component: m.default })),
                },
              ],
            },
          ]
        : []),
    ],
  },
])
