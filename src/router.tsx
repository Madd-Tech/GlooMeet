import { createBrowserRouter, Navigate } from 'react-router-dom'
import AuthLayout from './layouts/AuthLayout'
import AppLayout from './layouts/AppLayout'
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

// Kerangka route GlooMeet, mengikuti daftar layar prototipe v2.
// Tur aplikasi = overlay di Jadwal (/jadwal?tur=1), bukan halaman sendiri.
export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/masuk" replace /> },
  {
    element: <AuthLayout />,
    children: [
      { path: 'masuk', element: <Masuk /> },
      { path: 'daftar', element: <Daftar /> },
      { path: 'cek-email', element: <CekEmail /> },
      { path: 'lupa-password', element: <LupaPassword /> },
      { path: 'onboarding', element: <Onboarding /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { path: 'jadwal', element: <Jadwal /> },
      { path: 'grup', element: <JelajahGrup /> },
      { path: 'grup/:grupId', element: <DetailGrup /> },
      { path: 'grup/baru', element: <BuatGrup /> },
      { path: 'grup/:grupId/chat', element: <ChatGrup /> },
      { path: 'grup/:grupId/utas/:utasId', element: <UtasGrup /> },
      { path: 'grup/:grupId/pengaturan', element: <PengaturanGrup /> },
      { path: 'sesi/baru', element: <BuatSesi /> },
      { path: 'sesi/:sesiId/edit', element: <BuatSesi /> },
      { path: 'sesi/:sesiId/berlangsung', element: <SesiBerlangsung /> },
      { path: 'sesi/:sesiId/check-in', element: <CheckInAnggota /> },
      { path: 'sesi/:sesiId/selesai', element: <SetelahSesi /> },
      { path: 'glooai', element: <GlooAI /> },
      { path: 'glooai/utas/:utasId', element: <GlooAI /> },
      { path: 'pesan', element: <Pesan /> },
      { path: 'pesan/:chatId', element: <ChatPribadi /> },
      { path: 'pesan/permintaan/:userId', element: <KirimPermintaan /> },
      { path: 'belajar', element: <Belajar /> },
      { path: 'belajar/jalur/:jalurId', element: <Jalur /> },
      { path: 'belajar/pelajaran/:pelajaranId', element: <Pelajaran /> },
      { path: 'belajar/pelajaran/:pelajaranId/selesai', element: <SelesaiPelajaran /> },
      { path: 'profil', element: <Profil /> },
      { path: 'orang/:userId', element: <ProfilOrang /> },
      { path: 'afinitas/:userId', element: <Afinitas /> },
      { path: 'notifikasi', element: <Notifikasi /> },
      { path: 'pengaturan', element: <Pengaturan /> },
      { path: 'pengaturan/google', element: <HubungkanGoogle /> },
      { path: 'moderasi', element: <Moderasi /> },
      { path: 'tentang', element: <Tentang /> },
    ],
  },
  // Halaman pratinjau komponen, hanya saat development (dibuang dari build produksi).
  ...(import.meta.env.DEV
    ? [{ path: 'dev/ui', lazy: () => import('./pages/dev/UiPreview').then((m) => ({ Component: m.default })) }]
    : []),
  { path: '*', element: <NotFound /> },
])
