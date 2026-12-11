import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout, FullScreenLayout } from './components/layout'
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
import UtasGrup from './pages/grup/UtasGrup'
import PengaturanGrup from './pages/grup/PengaturanGrup'
import BuatSesi from './pages/sesi/BuatSesi'
import SesiBerlangsung from './pages/sesi/SesiBerlangsung'
import CheckInAnggota from './pages/sesi/CheckInAnggota'
import SetelahSesi from './pages/sesi/SetelahSesi'
import GlooAI from './pages/glooai/GlooAI'
import Pesan from './pages/pesan/Pesan'
import ChatPribadi from './pages/pesan/ChatPribadi'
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
import Tentang from './pages/lainnya/Tentang'

// Kerangka route GlooMeet, mengikuti daftar layar prototipe.
// Tur aplikasi = overlay di Jadwal (/jadwal?tur=1), bukan halaman sendiri.
//
// Layout dipilih lewat route bersarang:
// - FullScreenLayout: layar penuh tanpa bottom nav.
// - AppLayout: semua halaman lain, dengan bottom nav 5 tab.
// Untuk memindahkan halaman antar-layout, pindahkan route-nya ke grup lain.
export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/masuk" replace /> },
  {
    element: <FullScreenLayout />,
    children: [
      // Auth & onboarding
      { path: 'masuk', element: <Masuk /> },
      { path: 'daftar', element: <Daftar /> },
      { path: 'cek-email', element: <CekEmail /> },
      { path: 'lupa-password', element: <LupaPassword /> },
      { path: 'onboarding', element: <Onboarding /> },
      // Percakapan
      { path: 'grup/:grupId/chat', element: <ChatGrup /> },
      { path: 'pesan/:chatId', element: <ChatPribadi /> },
      // Belajar & sesi yang butuh fokus penuh
      { path: 'belajar/pelajaran/:pelajaranId', element: <Pelajaran /> },
      { path: 'belajar/pelajaran/:pelajaranId/selesai', element: <SelesaiPelajaran /> },
      { path: 'sesi/:sesiId/berlangsung', element: <SesiBerlangsung /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      // 5 tab utama
      { path: 'jadwal', element: <Jadwal /> },
      { path: 'pesan', element: <Pesan /> },
      { path: 'glooai', element: <GlooAI /> },
      { path: 'belajar', element: <Belajar /> },
      { path: 'profil', element: <Profil /> },
      // Grup
      { path: 'grup', element: <JelajahGrup /> },
      { path: 'grup/baru', element: <BuatGrup /> },
      { path: 'grup/:grupId', element: <DetailGrup /> },
      { path: 'grup/:grupId/utas/:utasId', element: <UtasGrup /> },
      { path: 'grup/:grupId/pengaturan', element: <PengaturanGrup /> },
      // Sesi
      { path: 'sesi/baru', element: <BuatSesi /> },
      { path: 'sesi/:sesiId/edit', element: <BuatSesi /> },
      { path: 'sesi/:sesiId/check-in', element: <CheckInAnggota /> },
      { path: 'sesi/:sesiId/selesai', element: <SetelahSesi /> },
      // GlooAI, pesan, belajar, profil (turunan)
      { path: 'glooai/utas/:utasId', element: <GlooAI /> },
      { path: 'pesan/permintaan/:userId', element: <KirimPermintaan /> },
      { path: 'belajar/jalur/:jalurId', element: <Jalur /> },
      { path: 'orang/:userId', element: <ProfilOrang /> },
      { path: 'afinitas/:userId', element: <Afinitas /> },
      // Lainnya
      { path: 'notifikasi', element: <Notifikasi /> },
      { path: 'pengaturan', element: <Pengaturan /> },
      { path: 'pengaturan/google', element: <HubungkanGoogle /> },
      { path: 'moderasi', element: <Moderasi /> },
      { path: 'tentang', element: <Tentang /> },
    ],
  },
  // Halaman pratinjau komponen, hanya saat development (dibuang dari build produksi).
  ...(import.meta.env.DEV
    ? [
        {
          path: 'dev/ui',
          lazy: () => import('./pages/dev/UiPreview').then((m) => ({ Component: m.default })),
        },
      ]
    : []),
])
