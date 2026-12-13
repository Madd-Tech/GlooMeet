import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../../lib/cn'
import { IconButton } from './IconButton'

export interface SheetProps {
  open: boolean
  /** Dipanggil saat Escape, klik backdrop, atau tombol tutup. */
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  /** Slot aksi di bawah, mis. tombol Batal + Simpan. */
  footer?: ReactNode
  /** Elemen yang difokus saat dibuka. Default: elemen fokus pertama. */
  initialFocusRef?: RefObject<HTMLElement | null>
  hideCloseButton?: boolean
  className?: string
}

/** Sama dengan --dur-slow di tokens.css. */
const EXIT_MS = 260

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]'

// Sheet bertumpuk: hanya yang paling atas menangani Escape/Tab.
const stack: HTMLElement[] = []
let scrollLocks = 0
let savedOverflow = ''
let savedPaddingRight = ''

function lockScroll() {
  if (scrollLocks++ > 0) return
  const body = document.body
  const scrollbar = window.innerWidth - document.documentElement.clientWidth
  savedOverflow = body.style.overflow
  savedPaddingRight = body.style.paddingRight
  body.style.overflow = 'hidden'
  if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
}

function unlockScroll() {
  if (--scrollLocks > 0) return
  document.body.style.overflow = savedOverflow
  document.body.style.paddingRight = savedPaddingRight
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Bottom sheet di layar sempit, dialog di tengah pada lebar ≥600px.
 * Fokus terkunci di dalam dan kembali ke pemicu saat ditutup.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  initialFocusRef,
  hideCloseButton = false,
  className,
}: SheetProps) {
  const titleId = useId()
  const descId = useId()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const [mounted, setMounted] = useState(open)
  const [entered, setEntered] = useState(false)

  // Pasang saat dibuka; lepas setelah animasi keluar selesai.
  if (open && !mounted) setMounted(true)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (open) {
      let r2 = 0
      const r1 = requestAnimationFrame(() => {
        r2 = requestAnimationFrame(() => setEntered(true))
      })
      return () => {
        cancelAnimationFrame(r1)
        cancelAnimationFrame(r2)
      }
    }
    if (!mounted) return
    const t = window.setTimeout(
      () => {
        setMounted(false)
        setEntered(false)
      },
      prefersReducedMotion() ? 0 : EXIT_MS,
    )
    return () => window.clearTimeout(t)
  }, [open, mounted])

  // Fokus, kunci scroll, keyboard. Berjalan sebelum paint agar tema & fokus langsung benar.
  useLayoutEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const wrapper = wrapperRef.current
    if (!panel || !wrapper) return

    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    // Ikut tema bagian halaman tempat pemicu berada (berguna di /dev/ui).
    const theme = trigger?.closest('[data-theme]')?.getAttribute('data-theme')
    if (theme) wrapper.setAttribute('data-theme', theme)

    stack.push(panel)
    lockScroll()

    const first = initialFocusRef?.current ?? panel.querySelector<HTMLElement>(FOCUSABLE) ?? panel
    first.focus()

    function onKeyDown(e: KeyboardEvent) {
      if (stack[stack.length - 1] !== panel || !panel) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      )
      if (items.length === 0) {
        e.preventDefault()
        panel.focus()
        return
      }
      const firstItem = items[0]
      const lastItem = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === firstItem || !panel.contains(active))) {
        e.preventDefault()
        lastItem.focus()
      } else if (!e.shiftKey && (active === lastItem || !panel.contains(active))) {
        e.preventDefault()
        firstItem.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      const i = stack.lastIndexOf(panel)
      if (i !== -1) stack.splice(i, 1)
      unlockScroll()
      // Ditunda ke microtask: React memulihkan fokus lama di akhir commit,
      // jadi focus() langsung di sini akan ditimpa kembali ke isi sheet.
      queueMicrotask(() => {
        const active = document.activeElement
        const focusStillInside = !active || active === document.body || panel.contains(active)
        if (trigger?.isConnected && focusStillInside) trigger.focus()
      })
    }
  }, [open, initialFocusRef])

  if (!mounted) return null
  const visible = open && entered

  return createPortal(
    <div
      ref={wrapperRef}
      className="fixed inset-0 z-(--z-overlay) flex flex-col justify-end min-[600px]:items-center min-[600px]:justify-center min-[600px]:p-6"
    >
      <div
        aria-hidden
        onClick={() => onCloseRef.current()}
        className={cn(
          'absolute inset-0 bg-scrim transition-opacity duration-(--dur-slow) ease-standard',
          visible ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[92svh] w-full flex-col bg-surface text-ink outline-none',
          'rounded-t-sheet shadow-sheet min-[600px]:max-w-[480px] min-[600px]:rounded-sheet min-[600px]:shadow-pop',
          'transition-[transform,opacity] duration-(--dur-slow) ease-emphasized',
          visible
            ? 'translate-y-0 opacity-100 min-[600px]:scale-100'
            : 'translate-y-full opacity-0 min-[600px]:translate-y-0 min-[600px]:scale-95',
          className,
        )}
      >
        <div className="flex shrink-0 flex-col px-5 pt-2.5 min-[600px]:pt-5">
          <span
            aria-hidden
            className="mb-2 h-[5px] w-10 self-center rounded-pill bg-line min-[600px]:hidden"
          />
          <div className="flex items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-1 pt-2.5">
              <h2 id={titleId} className="m-0 text-title">
                {title}
              </h2>
              {description && (
                <p id={descId} className="m-0 text-small text-muted">
                  {description}
                </p>
              )}
            </div>
            {!hideCloseButton && (
              <IconButton
                label="Tutup"
                icon={<X aria-hidden />}
                onClick={() => onCloseRef.current()}
                className="-mr-2"
              />
            )}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-3 pb-4">{children}</div>
        {footer && (
          <div className="flex shrink-0 flex-wrap gap-2 border-t border-line px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] [&>*]:flex-1">
            {footer}
          </div>
        )}
        {!footer && <div className="shrink-0 pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </div>,
    document.body,
  )
}
