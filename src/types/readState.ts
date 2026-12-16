import type { Timestamp } from 'firebase/firestore'

export type ReadMarkerKey =
  | `group:${string}`
  | `chat:${string}`
  | `thread:${string}:${string}`
  | `derived:${string}`

/** readMarkers/{uid}/items/{key}, hanya milik pembaca. */
export interface ReadMarker {
  key: ReadMarkerKey
  lastReadAt: Timestamp
}
