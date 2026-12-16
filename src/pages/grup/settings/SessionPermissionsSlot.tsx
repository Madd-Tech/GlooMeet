/** TODO(Batch 3, A): tambahkan pilihan izin membuat sesi di bagian ini. */
export function SessionPermissionsSlot({ groupId }: { groupId: string }) {
  return (
    <section data-group={groupId} aria-label="Izin membuat sesi">
      <h2 className="m-0 pl-1 text-caption font-semibold tracking-wider text-muted uppercase">
        Izin membuat sesi
      </h2>
    </section>
  )
}
