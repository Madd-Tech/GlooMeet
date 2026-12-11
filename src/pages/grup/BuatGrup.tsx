import Placeholder from '../../components/Placeholder'

export default function BuatGrup() {
  return (
    <Placeholder
      title="Buat grup"
      route="/grup/baru"
      desc="Form buat grup baru (dewasa atau pelajar)."
      links={[
        { label: "Selesai, buka chat grup", to: '/grup/contoh/chat' },
      ]}
    />
  )
}
