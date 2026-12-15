import { useLocation, useParams } from 'react-router-dom'
import { GroupDetailPane } from './components/GroupDetailPane'

/** Detail Grup (/grup/:grupId). Di tablet/desktop isi yang sama juga tampil di panel kanan Jelajah. */
export default function DetailGrup() {
  const { grupId = '' } = useParams()
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  return (
    <>
      {notice && (
        <p role="status" className="mx-4 mt-8 mb-0 rounded-field bg-hl-soft p-3 text-small">
          {notice}
        </p>
      )}
      <GroupDetailPane key={grupId} groupId={grupId} />
    </>
  )
}
