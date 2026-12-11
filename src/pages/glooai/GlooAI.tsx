import Placeholder from '../../components/Placeholder'

export default function GlooAI() {
  return (
    <Placeholder
      title="GlooAI"
      route="/glooai"
      desc="Asisten pribadi: aksi cepat dan daftar utas (cari teman, materi, jalur)."
      links={[
        { label: "Contoh utas", to: '/glooai/utas/contoh' },
      ]}
    />
  )
}
