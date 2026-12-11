import Placeholder from '../../components/Placeholder'

export default function ChatGrup() {
  return (
    <Placeholder
      title="Chat grup"
      route="/grup/:grupId/chat"
      desc="Chat grup, @GlooAI, kartu utas, usulan ketemuan, sesi tersemat."
      links={[
        { label: "Buka utas", to: '/grup/contoh/utas/contoh' },
        { label: "Pengaturan grup", to: '/grup/contoh/pengaturan' },
        { label: "Buat sesi", to: '/sesi/baru' },
      ]}
    />
  )
}
