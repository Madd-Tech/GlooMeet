import Placeholder from '../../components/Placeholder'

export default function Jadwal() {
  return (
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
  )
}
