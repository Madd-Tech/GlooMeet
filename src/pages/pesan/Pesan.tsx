import Placeholder from '../../components/Placeholder'

export default function Pesan() {
  return (
    <Placeholder
      title="Pesan"
      route="/pesan"
      desc="Daftar percakapan pribadi, grup, dan permintaan chat."
      links={[
        { label: "Chat pribadi", to: '/pesan/contoh' },
        { label: "Chat grup", to: '/grup/contoh/chat' },
        { label: "Kirim permintaan chat", to: '/pesan/permintaan/contoh' },
      ]}
    />
  )
}
