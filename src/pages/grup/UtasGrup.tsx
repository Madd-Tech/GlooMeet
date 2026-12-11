import Placeholder from '../../components/Placeholder'

export default function UtasGrup() {
  return (
    <Placeholder
      title="Utas GlooAI di grup"
      route="/grup/:grupId/utas/:utasId"
      desc="Satu utas GlooAI di grup: jawaban lengkap dan balasan anggota."
      links={[
        { label: "Kembali ke chat grup", to: '/grup/contoh/chat' },
      ]}
    />
  )
}
