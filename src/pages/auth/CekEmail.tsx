import { useState } from 'react'
import { Eye } from 'lucide-react'
import { AuthScreen } from '../../components/auth/AuthScreen'
import { FormMessage } from '../../components/auth/FormMessage'
import { Button, Card } from '../../components/ui'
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

  return (
    <AuthScreen
      title="Cek email kamu"
      intro={
        <>
          Kami kirim link verifikasi ke{' '}
          <strong className="font-semibold text-ink">{maskEmail(firebaseUser?.email)}</strong>.
          Buka emailnya, klik linknya, lalu kembali ke sini.
        </>
      }
      footer={
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={busy !== null}
            onClick={() => run('logout', () => logout({ to: '/daftar' }))}
          >
            Ganti email
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy !== null}
            onClick={() => run('logout', () => logout())}
          >
            Keluar
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <FormMessage tone="success">{notice}</FormMessage>
        <FormMessage tone="error">{error}</FormMessage>
        <Button size="lg" fullWidth loading={busy === 'check'} disabled={busy !== null} onClick={checkVerified}>
          Sudah verifikasi
        </Button>
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          loading={busy === 'resend'}
          disabled={busy !== null || cooldown.active}
          onClick={resend}
        >
          {cooldown.active ? `Kirim ulang (${cooldown.remaining} dtk)` : 'Kirim ulang'}
        </Button>
      </div>

      <Card className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <Eye aria-hidden className="mt-0.5 size-5 shrink-0 text-acc" />
          <p className="m-0 text-small text-ink">
            Selama emailmu belum terverifikasi, kamu hanya bisa melihat grup publik. Gabung grup,
            chat, dan sesi terbuka setelah verifikasi.
          </p>
        </div>
        <Button to="/grup" variant="secondary" fullWidth>
          Lihat grup publik dulu
        </Button>
      </Card>
    </AuthScreen>
  )
}
