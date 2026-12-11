import Placeholder from '../../components/Placeholder'

export default function SesiBerlangsung() {
  return (
    <Placeholder
      title="Sesi berlangsung (host)"
      route="/sesi/:sesiId/berlangsung"
      desc="Host: buka Meet, daftar peserta, tandai manual, akhiri sesi."
      links={[
        { label: "Akhiri sesi", to: '/sesi/contoh/selesai' },
      ]}
    />
  )
}
