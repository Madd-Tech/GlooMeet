import Placeholder from '../../components/Placeholder'

export default function LupaPassword() {
  return (
    <Placeholder
      title="Lupa password"
      route="/lupa-password"
      desc="Kirim link reset, buka email, buat password baru."
      links={[
        { label: "Kembali ke Masuk", to: '/masuk' },
      ]}
    />
  )
}
