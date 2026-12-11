import Placeholder from '../../components/Placeholder'

export default function Masuk() {
  return (
    <Placeholder
      title="Masuk"
      route="/masuk"
      desc="Form masuk email/password dan tombol Google."
      links={[
        { label: "Daftar akun", to: '/daftar' },
        { label: "Lupa password", to: '/lupa-password' },
        { label: "Masuk (lanjut ke Jadwal)", to: '/jadwal' },
      ]}
    />
  )
}
