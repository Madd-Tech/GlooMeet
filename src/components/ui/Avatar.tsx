import { forwardRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { cn } from '../../lib/cn'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg'

export interface AvatarProps {
  /** Nama orang/grup. Dipakai untuk inisial, warna fallback, dan alt. */
  name: string
  src?: string | null
  size?: AvatarSize
  /** 'circle' untuk orang, 'rounded' untuk grup. */
  shape?: 'circle' | 'rounded'
  /** Avatar asisten GlooAI (ikon ✨ + label "AI"). `name` diabaikan. */
  variant?: 'user' | 'glooai'
  /** Titik status di pojok kanan bawah. */
  status?: 'online' | 'offline'
  className?: string
}

const sizeClass: Record<AvatarSize, string> = {
  xs: 'size-6 text-[10px]',
  sm: 'size-8 text-[11.5px]',
  md: 'size-10 text-label',
  lg: 'size-14 text-title',
}

const roundedClass: Record<AvatarSize, string> = {
  xs: 'rounded-[8px]',
  sm: 'rounded-[10px]',
  md: 'rounded-field',
  lg: 'rounded-tile',
}

/**
 * Warna latar fallback, hanya dari token palet. Oranye (--acc) sengaja tidak
 * dipakai: warna itu penanda GlooAI.
 */
const FALLBACK_TONES = [
  'bg-hl-soft text-ink',
  'bg-chip text-ink',
  'bg-pill text-pill-ink',
  'bg-track text-ink',
] as const

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** "Alya Larasati" → "AL", "Dimas" → "DI". */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { name, src, size = 'md', shape = 'circle', variant = 'user', status, className },
  ref,
) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src && variant === 'user'
  const isAI = variant === 'glooai'
  const label = isAI ? 'GlooAI, asisten AI' : name

  return (
    <span
      ref={ref}
      role="img"
      aria-label={status ? `${label}, ${status === 'online' ? 'sedang online' : 'offline'}` : label}
      className={cn('relative inline-flex shrink-0', className)}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-full items-center justify-center overflow-hidden font-semibold select-none',
          sizeClass[size],
          isAI || shape === 'rounded' ? roundedClass[size] : 'rounded-pill',
          isAI
            ? 'bg-acc text-acc-ink'
            : !showImage && FALLBACK_TONES[hash(name) % FALLBACK_TONES.length],
        )}
      >
        {isAI ? (
          <Sparkles className="size-[55%]" />
        ) : showImage ? (
          <img
            src={src ?? undefined}
            alt=""
            className="size-full object-cover"
            onError={() => setFailedSrc(src ?? null)}
          />
        ) : (
          initials(name)
        )}
      </span>
      {isAI && (size === 'md' || size === 'lg') && (
        <span
          aria-hidden
          className="absolute -right-1.5 -bottom-1 rounded-pill bg-pill px-1.5 text-[9.5px] leading-4 font-semibold tracking-wide text-pill-ink ring-2 ring-surface"
        >
          AI
        </span>
      )}
      {status && !isAI && (
        <span
          aria-hidden
          className={cn(
            'absolute right-0 bottom-0 size-[28%] min-h-2 min-w-2 rounded-pill ring-2 ring-surface',
            status === 'online' ? 'bg-acc' : 'bg-edge',
          )}
        />
      )}
    </span>
  )
})
