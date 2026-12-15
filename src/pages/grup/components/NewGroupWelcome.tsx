import { useEffect, useState } from 'react'
import { Link } from 'lucide-react'
import { Button } from '../../../components/ui'

/**
 * Keadaan kosong Chat Grup: grup belum punya pesan (mis. baru saja dibuat).
 * TODO(Batch 2, layar chat): pakai sebagai keadaan kosong daftar pesan.
 */
export function NewGroupWelcome({ groupId }: { groupId: string }) {
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 3000)
    return () => clearTimeout(timer)
  }, [notice])

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/grup/${groupId}`)
      setNotice('Link undangan disalin.')
    } catch {
      setNotice('Link belum bisa disalin. Coba lagi.')
    }
  }

  return (
    <section
      aria-labelledby={`welcome-${groupId}`}
      className="flex flex-col items-center gap-3 rounded-card bg-surface px-5 py-8 text-center shadow-soft"
    >
      <h2 id={`welcome-${groupId}`} className="m-0 text-title font-semibold">
        Grupmu sudah siap
      </h2>
      <p className="m-0 text-small text-muted">Ajak teman atau mulai obrolan pertama.</p>
      <Button variant="secondary" size="sm" leftIcon={<Link aria-hidden />} onClick={copyInvite}>
        Salin link undangan
      </Button>
      <p role="status" className="m-0 min-h-5 text-caption text-muted">
        {notice}
      </p>
    </section>
  )
}
