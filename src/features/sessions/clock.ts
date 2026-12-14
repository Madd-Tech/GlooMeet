/** Interprestasikan jam tanpa zona sebagai WIB di semua perangkat. */
export function parseClock(value: string | null) {
  if (!value || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(value)) return
  const time = Date.parse(value + '+07:00')
  if (
    Number.isFinite(time) &&
    new Date(time + 7 * 3600000).toISOString().slice(0, value.length) === value
  )
    return time
}
/** Acuan data contoh tetap saat jam simulasi digeser. */
export const seedTime = Date.now()
/** Jam simulasi DEV berjalan sejak halaman dimuat. */
export function now() {
  const simulated =
    import.meta.env.DEV && typeof window !== 'undefined'
      ? parseClock(new URLSearchParams(window.location.search).get('now'))
      : undefined
  return (simulated ?? seedTime) + (Date.now() - seedTime)
}
