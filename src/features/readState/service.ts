import { readMarker } from '../../lib/firestore/paths'
import type { ReadMarkerKey } from '../../types'
import { actor, store, type Writer } from '../messaging/store'

function put(writer: Writer, uid: string, key: ReadMarkerKey) {
  const ref = readMarker(uid, key)
  writer.set(ref, { id: key, key, lastReadAt: store.stamp() })
}
const pending = new Map<
  string,
  { timer: ReturnType<typeof setTimeout>; result: Promise<void>; flush: () => void }
>()
/** Gabungkan permintaan per akun dan kunci. Semua pemanggil menunggu penulisan yang sama. */
export async function markRead(key: ReadMarkerKey) {
  const uid = actor().uid
  const id = uid + '/' + key
  const current = pending.get(id)
  if (current) {
    clearTimeout(current.timer)
    current.timer = setTimeout(current.flush, 250)
    return current.result
  }
  let flush: () => void = () => {}
  const result = new Promise<void>((resolve, reject) => {
    flush = () => {
      pending.delete(id)
      store
        .batch((writer) => {
          if (actor().uid === uid) put(writer, uid, key)
        })
        .then(resolve, reject)
    }
  })
  pending.set(id, { timer: setTimeout(flush, 250), result, flush })
  return result
}
