/**
 * Logika validasi form tanpa React, dipakai `useForm`:
 * - blur: field itu divalidasi dan errornya ditampilkan;
 * - mengetik: hanya error yang sudah tampil yang dihitung ulang (hilang begitu benar),
 *   error baru tidak muncul sebelum blur atau submit;
 * - submit: semua field divalidasi.
 */

export type FormErrors<V> = Partial<Record<keyof V, string>>

export type Validators<V> = {
  [K in keyof V]?: (value: V[K], values: V) => string | null
}

function validateField<V>(validators: Validators<V>, name: keyof V, values: V): string | null {
  return validators[name]?.(values[name], values) ?? null
}

/** Semua field divalidasi. */
export function validateAll<V extends object>(validators: Validators<V>, values: V): FormErrors<V> {
  const errors: FormErrors<V> = {}
  for (const name of Object.keys(validators) as (keyof V)[]) {
    const message = validateField(validators, name, values)
    if (message) errors[name] = message
  }
  return errors
}

/** Satu field divalidasi (blur), field lain tidak berubah. */
export function validateOne<V>(
  validators: Validators<V>,
  errors: FormErrors<V>,
  name: keyof V,
  values: V,
): FormErrors<V> {
  const message = validateField(validators, name, values)
  if ((errors[name] ?? null) === message) return errors
  const next = { ...errors }
  if (message) next[name] = message
  else delete next[name]
  return next
}

/**
 * Hitung ulang hanya error yang sedang tampil (saat mengetik). Field yang
 * bergantung pada field lain (mis. konfirmasi password) ikut diperbarui.
 */
export function revalidateShown<V>(
  validators: Validators<V>,
  errors: FormErrors<V>,
  values: V,
): FormErrors<V> {
  let changed = false
  const next = { ...errors }
  for (const name of Object.keys(errors) as (keyof V)[]) {
    if (!errors[name] || !validators[name]) continue
    const message = validateField(validators, name, values)
    if (message === errors[name]) continue
    changed = true
    if (message) next[name] = message
    else delete next[name]
  }
  return changed ? next : errors
}

/** Field pertama (urut validators) yang punya error, untuk diberi fokus saat submit. */
export function firstErrorField<V>(validators: Validators<V>, errors: FormErrors<V>): keyof V | null {
  return (Object.keys(validators) as (keyof V)[]).find((name) => errors[name]) ?? null
}
