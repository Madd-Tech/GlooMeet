import Placeholder from '../../components/Placeholder'

export default function CekEmail() {
  return (
    <Placeholder
      title="Cek email"
      route="/cek-email"
      desc="Menunggu verifikasi email, mode terbatas melihat grup publik."
      links={[
        { label: "Lanjut onboarding", to: '/onboarding' },
      ]}
    />
  )
}
