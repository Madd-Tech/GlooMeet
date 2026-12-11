import Placeholder from '../../components/Placeholder'

export default function Pelajaran() {
  return (
    <Placeholder
      title="Pelajaran"
      route="/belajar/pelajaran/:pelajaranId"
      desc="Video pelajaran, ringkasan, dan kuis."
      links={[
        { label: "Selesaikan pelajaran", to: '/belajar/pelajaran/contoh/selesai' },
      ]}
    />
  )
}
