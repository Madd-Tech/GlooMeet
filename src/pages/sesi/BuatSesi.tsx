import Placeholder from '../../components/Placeholder'

export default function BuatSesi() {
  return (
    <Placeholder
      title="Buat atau edit sesi"
      route="/sesi/baru"
      desc="Form sesi online: judul, waktu, link Meet, minimal peserta."
      links={[
        { label: "Kembali ke Jadwal", to: '/jadwal' },
      ]}
    />
  )
}
