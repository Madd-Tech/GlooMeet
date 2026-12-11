import Placeholder from '../../components/Placeholder'

export default function Daftar() {
  return (
    <Placeholder
      title="Daftar akun"
      route="/daftar"
      desc="Form daftar akun, pilih akun dewasa atau pelajar."
      links={[
        { label: "Kirim verifikasi", to: '/cek-email' },
        { label: "Sudah punya akun? Masuk", to: '/masuk' },
      ]}
    />
  )
}
