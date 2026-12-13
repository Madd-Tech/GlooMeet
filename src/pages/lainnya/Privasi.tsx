import Placeholder from '../../components/Placeholder'

export default function Privasi() {
  return (
    <Placeholder
      title="Kebijakan Privasi"
      route="/privasi"
      desc="Isi kebijakan privasi GlooMeet menyusul."
      links={[{ label: 'Syarat Layanan', to: '/syarat' }]}
    />
  )
}
