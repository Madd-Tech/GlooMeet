import Placeholder from '../../components/Placeholder'

export default function HubungkanGoogle() {
  return (
    <Placeholder
      title="Hubungkan akun Google"
      route="/pengaturan/google"
      desc="Sambungkan Google Calendar dan Meet."
      links={[
        { label: "Kembali ke Pengaturan", to: '/pengaturan' },
      ]}
    />
  )
}
