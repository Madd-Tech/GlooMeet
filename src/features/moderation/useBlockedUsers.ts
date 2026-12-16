import { useCallback, useMemo } from 'react'
import { useAuth } from '../auth'
import { useWatch, type Subscribe } from '../groups/useWatch'
import { ModerationError } from './moderationErrors'
import { moderationService } from './service'
import type { BlockDoc, BlockTarget } from './types'
import { useModerationActor } from './useModerationActor'

const EMPTY: BlockDoc[] = []

export interface UseBlockedUsersResult {
  /** Dokumen blok milik user aktif, terbaru dulu (berisi nama dan foto terblokir). */
  blocks: BlockDoc[]
  /** uid yang diblokir user aktif. Referensinya tetap selama daftarnya tidak berubah. */
  blockedUids: ReadonlySet<string>
  /** true bila user aktif memblokir `uid`. */
  isBlocked: (uid: string | undefined) => boolean
  loading: boolean
  error: Error | null
}

/**
 * Orang yang diblokir user aktif, realtime. Blok bersifat satu arah: hanya pemblokir
 * yang menyembunyikan pesan; yang diblokir tidak diberi tahu.
 *
 * ```tsx
 * const { isBlocked } = useBlockedUsers()
 * if (isBlocked(message.senderId)) return <BarisPesanTersembunyi />
 * ```
 *
 * Untuk pesan pribadi (Batch 5): jangan tampilkan permintaan chat dari `isBlocked(uid)`,
 * dan nonaktifkan kirim pesan ke orang yang diblokir. Arah sebaliknya (dia memblokir
 * kamu) tidak bisa dibaca klien; rules `chats` yang menolaknya.
 */
export function useBlockedUsers(): UseBlockedUsersResult {
  const uid = useAuth().firebaseUser?.uid
  const subscribe = useCallback<Subscribe<BlockDoc[]>>(
    (next, onError) => moderationService.watchBlocks(uid ?? '', next, onError),
    [uid],
  )
  const { data, loading, error } = useWatch(uid ? subscribe : null, EMPTY)
  return useMemo(() => {
    const blockedUids = new Set(data.map((b) => b.blockedUid))
    return {
      blocks: data,
      blockedUids,
      isBlocked: (target) => !!target && blockedUids.has(target),
      loading,
      error,
    }
  }, [data, loading, error])
}

export interface BlockActions {
  /**
   * Blokir `uid`. Isi `info` dengan nama/foto supaya muncul di daftar blokir.
   * Melempar `ModerationError` ('self_target', 'limited_mode', 'sanctioned').
   */
  blockUser(uid: string, info?: Omit<BlockTarget, 'uid'>): Promise<void>
  unblockUser(uid: string): Promise<void>
}

/**
 * Aksi blok untuk user aktif.
 *
 * ```tsx
 * const { blockUser } = useBlockActions()
 * await blockUser(member.uid, { displayName: member.displayName, photoURL: member.photoURL })
 * ```
 */
export function useBlockActions(): BlockActions {
  const actor = useModerationActor()
  const uid = actor?.uid
  const mode = actor?.mode ?? null
  return useMemo(() => {
    const me = () => {
      if (!uid) throw new ModerationError('limited_mode')
      return { uid, mode }
    }
    return {
      blockUser: async (target, info) => moderationService.block(me(), { ...info, uid: target }),
      unblockUser: async (target) => moderationService.unblock(me(), target),
    }
  }, [uid, mode])
}
