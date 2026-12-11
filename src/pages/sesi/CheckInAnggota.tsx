import Placeholder from '../../components/Placeholder'

export default function CheckInAnggota() {
  return (
    <Placeholder
      title="Check-in anggota"
      route="/sesi/:sesiId/check-in"
      desc="Anggota check-in lalu membuka Meet."
      links={[
        { label: "Setelah sesi", to: '/sesi/contoh/selesai' },
      ]}
    />
  )
}
