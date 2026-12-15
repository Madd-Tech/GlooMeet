/**
 * Slot "Sesi mendatang" di Detail Grup.
 * TODO(Batch 3, A): isi dengan sesi grup ini (kartu sesi + jumlah yang ikut).
 * Non-anggota hanya melihat jadwalnya; link Meet tampil setelah bergabung.
 */
export function UpcomingSessionsSlot({ groupId }: { groupId: string }) {
  return (
    <section aria-labelledby={`sesi-${groupId}`} className="flex flex-col gap-2">
      <h3 id={`sesi-${groupId}`} className="m-0 text-title font-semibold">
        Sesi mendatang
      </h3>
      <p className="m-0 rounded-tile bg-surface p-3.5 text-small">
        Belum ada sesi terjadwal. Admin biasanya mengumumkan sesi lewat chat grup.
      </p>
    </section>
  )
}
