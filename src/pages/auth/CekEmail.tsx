import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { AuthFooterLink, AuthScreen } from '../../components/auth/AuthScreen'
import { formatCountdown } from '../../components/auth/authDisplay'
import { FormMessage } from '../../components/auth/FormMessage'
import { MailTicket } from '../../components/auth/MailTicket'
import { Button } from '../../components/ui'
import { useAuth } from '../../features/auth'
import { resendVerification } from '../../features/auth/authActions'
import { authErrorMessage } from '../../features/auth/authErrors'
import { cooldownKeys } from '../../features/auth/cooldown'
import { maskEmail } from '../../features/auth/maskEmail'
import { useCooldown } from '../../features/auth/useCooldown'

type Busy = 'check' | 'resend' | 'logout' | null

export default function CekEmail() {
  const { firebaseUser, refreshUser, logout } = useAuth()
  // Guard hanya membuka layar ini untuk status 'unverified', jadi user pasti ada.
  const uid = firebaseUser?.uid ?? ''
  const cooldown = useCooldown(cooldownKeys.verifyEmail(uid))
  const [busy, setBusy] = useState<Busy>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(kind: Exclude<Busy, null>, action: () => Promise<void>) {
    if (busy) return
    setBusy(kind)
    setNotice(null)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const checkVerified = () =>
    run('check', async () => {
      // Kalau sudah terverifikasi, guard langsung mengalihkan ke Onboarding.
      const verified = await refreshUser()
      if (!verified) setNotice('Email belum terverifikasi. Cek folder spam juga ya.')
    })

  const resend = () =>
    run('resend', async () => {
      if (cooldown.active) return
      await resendVerification()
      cooldown.start()
      setNotice('Link verifikasi baru sudah kami kirim.')
    })

  const masked = maskEmail(firebaseUser?.email)

  return (
    <AuthScreen
      panel="verify"
      // Prototipe memakai tombol kembali, tapi user belum verifikasi tidak punya halaman
      // sebelumnya (Masuk/Daftar langsung mengalihkan ke sini). Logo dipakai sebagai gantinya.
      visual={<MailTicket label="Link verifikasi" email={masked} note="Dari GlooMeet" />}
      title="Cek email kamu"
      intro={
        <>
          Kami kirim link verifikasi ke <strong className="font-semibold text-ink">{masked}</strong>.
          Buka link itu untuk mengaktifkan akunmu. Tidak ada di kotak masuk? Cek folder Spam.
        </>
      }
      footer={
        <>
          <FormMessage tone="success">{notice}</FormMessage>
          <FormMessage tone="error">{error}</FormMessage>
          <Button size="lg" fullWidth loading={busy === 'check'} disabled={busy !== null} onClick={checkVerified}>
            Sudah verifikasi
          </Button>
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            className="num"
            loading={busy === 'resend'}
            disabled={busy !== null || cooldown.active}
            onClick={resend}
          >
            {cooldown.active ? `Kirim ulang dalam ${formatCountdown(cooldown.remaining)}` : 'Kirim ulang'}
          </Button>
          <AuthFooterLink>
            Salah email?
            <Button
              variant="link"
              size="sm"
              disabled={busy !== null}
              onClick={() => run('logout', () => logout({ to: '/daftar' }))}
            >
              Ganti email
            </Button>
            <span aria-hidden>·</span>
            <Button variant="link" size="sm" disabled={busy !== null} onClick={() => run('logout', () => logout())}>
              Keluar
            </Button>
          </AuthFooterLink>

          <div className="mt-1.5 flex items-center gap-3 border-t-[1.5px] border-dashed border-line pt-3.5">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-small font-medium text-ink">Mau lihat-lihat dulu?</span>
              <span className="text-caption text-muted">
                Mode terbatas: lihat grup publik tanpa gabung atau chat.
              </span>
            </span>
            <Button to="/grup" variant="secondary" size="sm" rightIcon={<ChevronRight aria-hidden />}>
              Lihat grup
            </Button>
          </div>
        </>
      }
    />
  )
}
