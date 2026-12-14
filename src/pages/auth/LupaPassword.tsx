import { useState } from 'react'
import { Info, LockKeyhole } from 'lucide-react'
import { AuthFooterLink, AuthScreen } from '../../components/auth/AuthScreen'
import { formatCountdown } from '../../components/auth/authDisplay'
import { FormMessage } from '../../components/auth/FormMessage'
import { MailTicket } from '../../components/auth/MailTicket'
import { TextLink } from '../../components/auth/TextLink'
import { Button, Input } from '../../components/ui'
import { sendResetEmail } from '../../features/auth/authActions'
import { authErrorField, authErrorMessage } from '../../features/auth/authErrors'
import { cooldownKeys } from '../../features/auth/cooldown'
import { maskEmail } from '../../features/auth/maskEmail'
import { useCooldown } from '../../features/auth/useCooldown'
import { useForm } from '../../features/auth/useForm'
import { validateEmail } from '../../features/auth/validation'

export default function LupaPassword() {
  const cooldown = useCooldown(cooldownKeys.resetPassword)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm({ email: '' }, { email: validateEmail })

  async function send(email: string) {
    if (submitting || cooldown.active) return
    setSubmitting(true)
    setFormError(null)
    try {
      await sendResetEmail(email)
      cooldown.start()
      setSent(true)
    } catch (error) {
      if (!sent && authErrorField(error) === 'email') form.setFieldError('email', authErrorMessage(error))
      else setFormError(authErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  const onSubmit = form.handleSubmit(({ email }) => send(email))
  const waitLabel = cooldown.active ? ` dalam ${formatCountdown(cooldown.remaining)}` : ''

  if (sent) {
    const masked = maskEmail(form.values.email)
    return (
      <AuthScreen
        panel="reset"
        back="/masuk"
        backLabel="Kembali ke Masuk"
        visual={<MailTicket label="Link reset password" email={masked} tilt="right" />}
        title="Link reset terkirim"
        intro={
          <span role="status">
            Kalau <strong className="font-semibold text-ink">{masked}</strong> terdaftar di GlooMeet,
            link untuk membuat password baru sudah ada di kotak masukmu.
          </span>
        }
        footer={
          <>
            <FormMessage tone="error">{formError}</FormMessage>
            <Button to="/masuk" size="lg" fullWidth>
              Kembali ke Masuk
            </Button>
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              className="num"
              loading={submitting}
              disabled={cooldown.active}
              onClick={() => void send(form.values.email)}
            >
              {`Kirim ulang${waitLabel}`}
            </Button>
            <AuthFooterLink>
              Salah email?
              <Button variant="link" size="sm" onClick={() => setSent(false)}>
                Ganti email
              </Button>
            </AuthFooterLink>
          </>
        }
      >
        <p className="m-0 flex items-start gap-2.5 text-small text-ink">
          <Info aria-hidden className="mt-0.5 size-4.5 shrink-0 text-teal-ink" />
          Tidak ada di kotak masuk? Cek folder Spam atau Promosi.
        </p>
      </AuthScreen>
    )
  }

  return (
    <AuthScreen
      panel="reset"
      back="/masuk"
      backLabel="Kembali ke Masuk"
      visual={
        <span aria-hidden className="flex size-14 items-center justify-center rounded-tile bg-surface text-teal-ink shadow-soft">
          <LockKeyhole className="size-6.5" />
        </span>
      }
      title="Lupa password?"
      intro="Masukkan email akunmu. Kami kirim link untuk membuat password baru."
      footer={
        <AuthFooterLink>
          Ingat password-mu?
          <TextLink to="/masuk" standalone>
            Masuk
          </TextLink>
        </AuthFooterLink>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nama@email.com"
          {...form.text('email')}
        />
        <FormMessage tone="error">{formError}</FormMessage>
        <Button
          type="submit"
          size="lg"
          fullWidth
          className="num"
          loading={submitting}
          disabled={cooldown.active}
        >
          {cooldown.active ? `Kirim lagi${waitLabel}` : 'Kirim link reset'}
        </Button>
      </form>
    </AuthScreen>
  )
}
