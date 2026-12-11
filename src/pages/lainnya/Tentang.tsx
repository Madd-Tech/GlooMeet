import Placeholder from '../../components/Placeholder'

export default function Tentang() {
  return (
    <Placeholder
      title="Tentang GlooMeet"
      route="/tentang"
      desc="Info aplikasi dan tim."
      links={[
        { label: "Kembali ke Profil", to: '/profil' },
      ]}
    />
  )
}
