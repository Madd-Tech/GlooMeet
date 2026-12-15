import { PageHeader } from '../../../components/layout'
import { Button, Skeleton } from '../../../components/ui'

export function ChatLoading() {
  return (
    <div role="status" className="flex flex-1 flex-col justify-end gap-4 p-4">
      <span className="sr-only">Memuat pesan…</span>
      {['w-2/3', 'w-1/2 self-end', 'w-3/4', 'w-1/3 self-end'].map((style) => (
        <Skeleton key={style} className={'h-14 rounded-tile ' + style} />
      ))}
    </div>
  )
}
export function ChatUnavailable({
  removed,
  error,
  retry,
}: {
  removed?: boolean
  error?: boolean
  retry: () => void
}) {
  return (
    <>
      <PageHeader title="Chat grup" back="/grup" />
      <div role="status" className="m-auto flex flex-col gap-4 px-4 text-center">
        <p>
          {removed
            ? 'Kamu tidak lagi menjadi anggota grup ini'
            : error
              ? 'Chat belum bisa dimuat. Periksa koneksimu.'
              : 'Grup tidak tersedia'}
        </p>
        {error && <Button onClick={retry}>Coba lagi</Button>}
        <Button to="/grup" variant="secondary">
          Ke Jelajah grup
        </Button>
      </div>
    </>
  )
}
