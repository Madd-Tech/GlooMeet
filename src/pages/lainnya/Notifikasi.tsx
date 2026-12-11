import Placeholder from '../../components/Placeholder'

export default function Notifikasi() {
  return (
    <Placeholder
      title="Notifikasi"
      route="/notifikasi"
      desc="Daftar notifikasi dengan filter (sesi, utas, permintaan)."
      links={[
        { label: "Kembali ke Jadwal", to: '/jadwal' },
      ]}
    />
  )
}
