import Placeholder from '../../components/Placeholder'

export default function Pengaturan() {
  return (
    <Placeholder
      title="Pengaturan akun"
      route="/pengaturan"
      desc="Pengaturan akun, notifikasi, tema, putar ulang tur."
      links={[
        { label: "Hubungkan Google", to: '/pengaturan/google' },
        { label: "Putar ulang tur", to: '/jadwal?tur=1' },
      ]}
    />
  )
}
