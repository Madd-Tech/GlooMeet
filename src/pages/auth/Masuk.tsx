import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AuthFooterLink, AuthScreen } from '../../components/auth/AuthScreen'
import { FormMessage } from '../../components/auth/FormMessage'
import { TextLink } from '../../components/auth/TextLink'
import { Button, Input } from '../../components/ui'
import illustration from '../../assets/ilustrasi-belajar-bareng.svg'
import { signInWithEmail } from '../../features/auth/authActions'
import { authErrorField, authErrorMessage } from '../../features/auth/authErrors'
import { useForm } from '../../features/auth/useForm'
import { validateEmail, validatePasswordFilled } from '../../features/auth/validation'

export default function Masuk() {
  const location = useLocation()
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm(
    { email: '', password: '' },
    { email: validateEmail, password: validatePasswordFilled },
  )

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    if (submitting) return
    setSubmitting(true)
    setFormError(null)
    try {
      // Berhasil → guard memilih tujuan: Cek Email, Onboarding, tujuan asal, atau Beranda.
      await signInWithEmail(email, password)
    } catch (error) {
      if (authErrorField(error) === 'email') form.setFieldError('email', authErrorMessage(error))
      else setFormError(authErrorMessage(error))
      setSubmitting(false)
    }
  })

  return (
    <AuthScreen
      panel="masuk"
      title="Belajar bareng, siapa pun kamu"
      intro="Masuk untuk lanjut ke grup belajar dan sesi terjadwalmu."
      visual={<img src={illustration} alt="" className="mx-auto block h-auto w-full max-w-72" />}
      footer={
        <AuthFooterLink>
          Belum punya akun?
          <TextLink to="/daftar" state={location.state} standalone>
            Daftar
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
        <div className="flex flex-col gap-1">
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            {...form.text('password')}
          />
          <TextLink to="/lupa-password" standalone className="self-end text-small">
            Lupa password?
          </TextLink>
        </div>
        <FormMessage tone="error">{formError}</FormMessage>
        <Button type="submit" size="lg" fullWidth loading={submitting}>
          Masuk
        </Button>
      </form>
    </AuthScreen>
  )
}
