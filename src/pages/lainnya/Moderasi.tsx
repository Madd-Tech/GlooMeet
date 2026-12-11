import Placeholder from '../../components/Placeholder'

export default function Moderasi() {
  return (
    <Placeholder
      title="Antrean moderasi"
      route="/moderasi"
      desc="Laporan yang menunggu ditinjau."
      links={[
        { label: "Kembali ke Profil", to: '/profil' },
      ]}
    />
  )
}
