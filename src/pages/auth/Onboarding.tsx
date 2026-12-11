import Placeholder from '../../components/Placeholder'

export default function Onboarding() {
  return (
    <Placeholder
      title="Onboarding"
      route="/onboarding"
      desc="Pilih minat dan tujuan belajar, GlooAI menyarankan grup."
      links={[
        { label: "Selesai, mulai tur", to: '/jadwal?tur=1' },
      ]}
    />
  )
}
