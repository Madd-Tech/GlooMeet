import Placeholder from '../../components/Placeholder'

export default function JelajahGrup() {
  return (
    <Placeholder
      title="Jelajah grup"
      route="/grup"
      desc="Cari dan rekomendasi grup belajar."
      links={[
        { label: "Detail grup", to: '/grup/contoh' },
        { label: "Buat grup", to: '/grup/baru' },
      ]}
    />
  )
}
