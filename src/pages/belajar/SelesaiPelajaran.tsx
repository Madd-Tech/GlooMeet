import Placeholder from '../../components/Placeholder'

export default function SelesaiPelajaran() {
  return (
    <Placeholder
      title="Pelajaran selesai"
      route="/belajar/pelajaran/:pelajaranId/selesai"
      desc="Ringkasan hasil dan ajak grup belajar bareng."
      links={[
        { label: "Kembali ke Belajar", to: '/belajar' },
      ]}
    />
  )
}
