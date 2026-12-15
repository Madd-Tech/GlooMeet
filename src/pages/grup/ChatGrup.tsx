import { useParams } from 'react-router-dom'
import Placeholder from '../../components/Placeholder'
import { useGroupMessages } from '../../features/groups'
import { NewGroupWelcome } from './components/NewGroupWelcome'

export default function ChatGrup() {
  const { grupId } = useParams()
  const { messages, loading } = useGroupMessages(grupId)
  const id = grupId ?? 'contoh'

  return (
    <>
      <Placeholder
        title="Chat grup"
        route="/grup/:grupId/chat"
        desc="Chat grup, @GlooAI, kartu utas, usulan ketemuan, sesi tersemat."
        links={[
          { label: 'Detail grup', to: `/grup/${id}` },
          { label: 'Buka utas', to: `/grup/${id}/utas/contoh` },
          { label: 'Pengaturan grup', to: `/grup/${id}/pengaturan` },
          { label: 'Buat sesi', to: '/sesi/baru' },
        ]}
      />
      {grupId && !loading && messages.length === 0 && (
        <div className="px-4 pb-8">
          <NewGroupWelcome groupId={grupId} />
        </div>
      )}
    </>
  )
}
