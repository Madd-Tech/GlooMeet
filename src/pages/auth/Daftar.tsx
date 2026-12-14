import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Check } from 'lucide-react'
import { AuthFooterLink, AuthScreen } from '../../components/auth/AuthScreen'
import { passwordChecks } from '../../components/auth/authDisplay'
import { FormMessage } from '../../components/auth/FormMessage'
import { TextLink } from '../../components/auth/TextLink'
import { Button, Checkbox, Input } from '../../components/ui'
import { cn } from '../../lib/cn'
import { registerWithEmail } from '../../features/auth/authActions'
import { authErrorField, authErrorMessage } from '../../features/auth/authErrors'
import { useForm } from '../../features/auth/useForm'
import {
  validateEmail,
  validateNewPassword,
  validatePasswordConfirm,
  validateTermsAccepted,
} from '../../features/auth/validation'

export default function Daftar() {
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm(
    { email: '', password: '', confirm: '', terms: false },
    {
      email: validateEmail,
      password: validateNewPassword,
      confirm: (value, values) => validatePasswordConfirm(value, values.password),
      terms: validateTermsAccepted,
    },
  )

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    if (submitting) return
    setSubmitting(true)
    setFormError(null)
    try {
      // Berhasil → status 'unverified' → guard mengalihkan ke Cek Email.
      await registerWithEmail(email, password)
    } catch (error) {
      const field = authErrorField(error)
      if (field) form.setFieldError(field, authErrorMessage(error))
      else setFormError(authErrorMessage(error))
      setSubmitting(false)
    }
  })

  return (
    <AuthScreen
      panel="daftar"
      title="Buat akun"
      intro="Untuk pelajar, mahasiswa, dan siapa saja yang berusia 16 tahun ke atas."
      back
      backLabel="Kembali ke Masuk"
      footer={
        <AuthFooterLink>
          Sudah punya akun?
          <TextLink to="/masuk" state={location.state} standalone>
            Masuk
          </TextLink>
        </AuthFooterLink>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Input
          label="Email pribadi"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nama@email.com"
          hint="Kami kirim link verifikasi ke email ini."
          {...form.text('email')}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint={<PasswordChecklist value={form.values.password} />}
          {...form.text('password')}
        />
        <Input
          label="Ulangi password"
          type="password"
          autoComplete="new-password"
          {...form.text('confirm')}
        />
        <Checkbox
          label={
            <>
              Saya setuju dengan{' '}
              <TextLink to="/syarat" target="_blank" rel="noopener">
                Syarat &amp; Ketentuan
              </TextLink>{' '}
              dan{' '}
              <TextLink to="/privasi" target="_blank" rel="noopener">
                Kebijakan Privasi
              </TextLink>{' '}
              GlooMeet.
            </>
          }
          {...form.checkbox('terms')}
        />
        <FormMessage tone="error">{formError}</FormMessage>
        <Button type="submit" size="lg" fullWidth loading={submitting}>
          Daftar
        </Button>
      </form>
    </AuthScreen>
  )
}

/** Syarat password yang langsung tercentang saat diketik (hanya tampilan). */
function PasswordChecklist({ value }: { value: string }) {
  return (
    <span className="mt-0.5 flex flex-col gap-1">
      {passwordChecks(value).map((check) => (
        <span
          key={check.label}
          className={cn(
            'flex items-center gap-2 text-label',
            check.ok ? 'font-medium text-teal-ink' : 'text-muted',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'flex size-4.5 shrink-0 items-center justify-center rounded-full border-[1.5px]',
              check.ok ? 'border-pill bg-pill text-pill-ink' : 'border-edge text-transparent',
            )}
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
          {check.label}
          <span className="sr-only">{check.ok ? '(terpenuhi)' : '(belum)'}</span>
        </span>
      ))}
    </span>
  )
}
