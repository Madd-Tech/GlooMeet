import type { ReactNode } from 'react'
import { Card } from '../../../components/ui'

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="m-0 mb-2 pl-1 text-caption font-semibold tracking-wider text-muted uppercase">
        {title}
      </h2>
      <Card className="flex flex-col gap-3">{children}</Card>
    </section>
  )
}
