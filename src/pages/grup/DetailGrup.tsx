import Placeholder from '../../components/Placeholder'

export default function DetailGrup() {
  return (
    <Placeholder
      title="Detail grup"
      route="/grup/:grupId"
      desc="Info grup publik/privat, sesi mendatang, tombol gabung."
      links={[
        { label: "Buka chat grup", to: '/grup/contoh/chat' },
      ]}
    />
  )
}
