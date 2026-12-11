import Placeholder from '../../components/Placeholder'

export default function ProfilOrang() {
  return (
    <Placeholder
      title="Profil orang lain"
      route="/orang/:userId"
      desc="Profil pengguna lain dan tombol kirim permintaan chat."
      links={[
        { label: "Kirim permintaan chat", to: '/pesan/permintaan/contoh' },
      ]}
    />
  )
}
