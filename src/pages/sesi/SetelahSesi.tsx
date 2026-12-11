import Placeholder from '../../components/Placeholder'

export default function SetelahSesi() {
  return (
    <Placeholder
      title="Konfirmasi setelah sesi"
      route="/sesi/:sesiId/selesai"
      desc="Konfirmasi kehadiran dan catatan setelah sesi."
      links={[
        { label: "Kembali ke Jadwal", to: '/jadwal' },
      ]}
    />
  )
}
