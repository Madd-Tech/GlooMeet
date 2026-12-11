import Placeholder from '../../components/Placeholder'

export default function PengaturanGrup() {
  return (
    <Placeholder
      title="Pengaturan grup"
      route="/grup/:grupId/pengaturan"
      desc="Pengaturan grup untuk admin: anggota, privasi, kapasitas."
      links={[
        { label: "Kembali ke chat grup", to: '/grup/contoh/chat' },
      ]}
    />
  )
}
