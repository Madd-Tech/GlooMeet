import type { WriteBatch } from 'firebase/firestore'
import type { Session } from '../../types'
type Extension = (
  batch: WriteBatch,
  session: Session,
  confirmedUids: readonly string[],
  viewerUid: string,
) => void | Promise<void>
let extension: Extension | undefined
/** Batch 6 dapat menambahkan tulisan ke batch konfirmasi sebelum commit. Mengembalikan pelepas registrasi. */
export function registerConfirmationExtension(handler: Extension) {
  extension = handler
  return () => {
    if (extension === handler) extension = undefined
  }
}
export const extendConfirmation: Extension = (...args) => extension?.(...args)
