import Placeholder from '../components/Placeholder'

export default function NotFound() {
  return (
    <Placeholder
      title="Halaman tidak ditemukan"
      route="*"
      desc="Alamat ini belum ada di GlooMeet."
      links={[{ label: 'Ke Jadwal', to: '/jadwal' }]}
    />
  )
}
