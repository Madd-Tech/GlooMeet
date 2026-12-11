import Placeholder from '../../components/Placeholder'

export default function Afinitas() {
  return (
    <Placeholder
      title="Momen afinitas"
      route="/afinitas/:userId"
      desc="Momen afinitas khusus dengan teman belajar."
      links={[
        { label: "Kembali ke Profil", to: '/profil' },
      ]}
    />
  )
}
