import { useMemo } from 'react'
import type { Message, Thread } from '../../types'
import { useWatch, type Subscribe } from '../groups/useWatch'
import { threadService } from './service'
import type { Viewer } from './types'
import { directoryOriginIds } from './threadDirectory'

const empty: Message[] = []

/** Periksa juga pesan lama. Pembaruan jumlah balasan tidak memulai ulang listener induk. */
export function useDirectoryOrigins(group: string, viewer: Viewer | undefined, threads: Thread[]) {
  const key = useMemo(() => JSON.stringify(directoryOriginIds(threads)), [threads])
  const uid = viewer?.uid,
    mode = viewer?.mode
  const source = useMemo<Subscribe<Message[]> | null>(() => {
    const ids: string[] = JSON.parse(key)
    if (!ids.length || !uid || !mode) return null
    // Dua pilihan audience dikombinasikan dengan maksimal 15 ID per kueri.
    const chunks: string[][] = []
    for (let i = 0; i < ids.length; i += 15) chunks.push(ids.slice(i, i + 15))
    return (next, error) => {
      const pages = new Map<number, Message[]>()
      const stops = chunks.map(([first, ...rest], index) =>
        threadService.watchOrigins(
          { uid, mode },
          group,
          first,
          ...rest,
        )((messages) => {
          pages.set(index, messages)
          if (pages.size === chunks.length) next([...pages.values()].flat())
        }, error),
      )
      return () => stops.forEach((stop) => stop())
    }
  }, [key, uid, mode, group])
  return useWatch(source, empty)
}
