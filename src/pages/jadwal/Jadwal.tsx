import Placeholder from '../../components/Placeholder'
import { SanctionBanner } from '../../features/moderation'

export default function Jadwal() {
  return (
    <>
      {/* Batch 2.6: banner sanksi di Beranda. A memindahkannya saat Jadwal dibangun. */}
      <SanctionBanner className="mx-4 mt-4" />
      <Placeholder
        title="Jadwal"
        route="/jadwal"
        desc="Tab utama: agenda sesi, blok belajar, usulan ketemuan. Tur aplikasi tampil sebagai overlay lewat ?tur=1."
        links={[
          { label: "Jelajah grup", to: '/grup' },
          { label: "Buat sesi", to: '/sesi/baru' },
          { label: "Check-in sesi", to: '/sesi/contoh/check-in' },
          { label: "Notifikasi", to: '/notifikasi' },
          { label: "Hubungkan Google", to: '/pengaturan/google' },
        ]}
      />
    </>
  )
}
