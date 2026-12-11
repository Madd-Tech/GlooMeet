import Placeholder from '../../components/Placeholder'

export default function Belajar() {
  return (
    <Placeholder
      title="Belajar"
      route="/belajar"
      desc="Tab Belajar: lanjutkan video, jalur kamu, progres."
      links={[
        { label: "Buka jalur", to: '/belajar/jalur/contoh' },
        { label: "Lanjutkan pelajaran", to: '/belajar/pelajaran/contoh' },
      ]}
    />
  )
}
