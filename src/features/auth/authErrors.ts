/**
 * Pesan error Firebase Auth dalam Bahasa Indonesia. Dipakai semua layar auth.
 *
 * Password salah, user tidak ditemukan, dan kredensial tidak valid sengaja
 * memakai satu pesan yang sama supaya tidak membocorkan email mana yang terdaftar.
 */

const WRONG_CREDENTIALS = 'Email atau password salah.'

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Email ini sudah dipakai akun lain. Coba masuk, atau pakai email lain.',
  'auth/invalid-email': 'Format email belum benar, contoh: nama@gmail.com',
  'auth/missing-email': 'Isi email dulu.',
  'auth/weak-password': 'Password terlalu lemah. Pakai minimal 8 karakter dengan huruf dan angka.',
  'auth/missing-password': 'Isi password dulu.',
  'auth/wrong-password': WRONG_CREDENTIALS,
  'auth/user-not-found': WRONG_CREDENTIALS,
  'auth/invalid-credential': WRONG_CREDENTIALS,
  'auth/invalid-login-credentials': WRONG_CREDENTIALS,
  'auth/network-request-failed': 'Koneksi internet bermasalah. Cek jaringanmu, lalu coba lagi.',
  'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.',
  'auth/quota-exceeded': 'Batas pengiriman sedang tercapai. Coba lagi nanti.',
  'auth/user-disabled': 'Akun ini dinonaktifkan. Hubungi kami kalau menurutmu ini keliru.',
}

const FALLBACK = 'Ada yang tidak beres. Coba lagi sebentar lagi ya.'

/** Kode error Firebase (mis. 'auth/invalid-email'), atau null bila bukan error Firebase. */
export function authErrorCode(error: unknown): string | null {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: unknown }).code
    return typeof code === 'string' ? code : null
  }
  return null
}

/** Pesan untuk ditampilkan ke pengguna. Kode yang tidak dikenal memakai pesan umum. */
export function authErrorMessage(error: unknown): string {
  const code = authErrorCode(error)
  return (code && MESSAGES[code]) || FALLBACK
}

/**
 * Field form yang terkait error ini, supaya pesannya tampil di bawah field.
 * `null` = tampilkan sebagai error form. Error kredensial sengaja tidak ditempel
 * ke satu field.
 */
export function authErrorField(error: unknown): 'email' | 'password' | null {
  switch (authErrorCode(error)) {
    case 'auth/email-already-in-use':
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return 'email'
    case 'auth/weak-password':
    case 'auth/missing-password':
      return 'password'
    default:
      return null
  }
}
