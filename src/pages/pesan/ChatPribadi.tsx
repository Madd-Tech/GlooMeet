import Placeholder from '../../components/Placeholder'

export default function ChatPribadi() {
  return (
    <Placeholder
      title="Chat pribadi"
      route="/pesan/:chatId"
      desc="Chat satu lawan satu, termasuk usulan ketemuan."
      links={[
        { label: "Profil orang ini", to: '/orang/contoh' },
      ]}
    />
  )
}
