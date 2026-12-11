import Placeholder from '../../components/Placeholder'

export default function Jalur() {
  return (
    <Placeholder
      title="Jalur belajar"
      route="/belajar/jalur/:jalurId"
      desc="Peta pelajaran dalam satu jalur."
      links={[
        { label: "Buka pelajaran", to: '/belajar/pelajaran/contoh' },
      ]}
    />
  )
}
