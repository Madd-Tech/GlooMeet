import { useParams } from 'react-router-dom'
import { GroupDetailPane } from './components/GroupDetailPane'

/** Detail Grup (/grup/:grupId). Di tablet/desktop isi yang sama juga tampil di panel kanan Jelajah. */
export default function DetailGrup() {
  const { grupId = '' } = useParams()
  return <GroupDetailPane key={grupId} groupId={grupId} />
}
