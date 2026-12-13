/** Menyamarkan email: huruf pertama + *** + domain, mis. 'andi@gmail.com' → 'a***@gmail.com'. */
export function maskEmail(email: string | null | undefined): string {
  const value = (email ?? '').trim()
  const at = value.lastIndexOf('@')
  if (at <= 0) return value ? `${value[0]}***` : ''
  return `${value[0]}***${value.slice(at)}`
}
