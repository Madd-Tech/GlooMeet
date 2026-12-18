import type { Thread } from '../../types'

export type StatusFilter = 'all' | Thread['status']

export function directoryPath(groupId: string) {
  return '/grup/' + encodeURIComponent(groupId) + '/utas'
}

/** Cari semua kata pada judul tanpa mengubah urutan aktivitas atau membuka isi pesan. */
export function filterThreads(
  threads: Thread[],
  uid: string,
  query: string,
  status: StatusFilter,
  following: boolean,
) {
  const words = query.trim().toLocaleLowerCase('id').split(/\s+/)
  return threads.filter((t) => {
    if (status !== 'all' && t.status !== status) return false
    if (following && !t.followerUids.includes(uid)) return false
    const title = t.title.toLocaleLowerCase('id')
    return words.every((word) => title.includes(word))
  })
}
/** Kunci stabil untuk pesan asal dan konteks, terlepas dari urutan balasan terbaru. */
export function directoryOriginIds(threads: Thread[]) {
  const ids = new Set<string>()
  for (const t of threads) {
    ids.add(t.rootMessageId)
    if (t.contextMessageId) ids.add(t.contextMessageId)
  }
  return [...ids].sort()
}
