import Placeholder from '../../components/Placeholder'

export default function KirimPermintaan() {
  return (
    <Placeholder
      title="Kirim permintaan chat"
      route="/pesan/permintaan/:userId"
      desc="Kirim permintaan chat ke orang yang belum terhubung."
      links={[
        { label: "Kembali ke Pesan", to: '/pesan' },
      ]}
    />
  )
}
