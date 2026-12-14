import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'

/**
 * Pesan error untuk kelompok pilihan yang bukan `Input` (jenjang, minat).
 * Live region selalu ada supaya error yang muncul diumumkan.
 */
export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  return (
    <div aria-live="polite">
      {children && (
        <p id={id} className="m-0 flex items-start gap-1.5 text-label font-medium text-err">
          <CircleAlert aria-hidden className="mt-px size-4 shrink-0" />
          {children}
        </p>
      )}
    </div>
  )
}
