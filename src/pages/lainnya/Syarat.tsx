import Placeholder from '../../components/Placeholder'

export default function Syarat() {
  return (
    <Placeholder
      title="Syarat Layanan"
      route="/syarat"
      desc="Isi syarat layanan GlooMeet menyusul."
      links={[{ label: 'Kebijakan Privasi', to: '/privasi' }]}
    />
  )
}
