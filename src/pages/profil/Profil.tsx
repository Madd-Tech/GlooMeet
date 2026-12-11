import Placeholder from '../../components/Placeholder'

export default function Profil() {
  return (
    <Placeholder
      title="Profil"
      route="/profil"
      desc="Profil dan dashboard aktivitas."
      links={[
        { label: "Pengaturan", to: '/pengaturan' },
        { label: "Momen afinitas", to: '/afinitas/contoh' },
        { label: "Moderasi", to: '/moderasi' },
        { label: "Tentang", to: '/tentang' },
      ]}
    />
  )
}
