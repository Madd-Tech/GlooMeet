import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AuthScreen } from '../../components/auth/AuthScreen'
import { FormMessage } from '../../components/auth/FormMessage'
import { TextLink } from '../../components/auth/TextLink'
import { Button, Input } from '../../components/ui'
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
      title="Masuk"
      intro="Selamat datang kembali. Masuk untuk lanjut belajar bareng grupmu."
      footer={
        <p className="m-0">
          Belum punya akun?{' '}
          <TextLink to="/daftar" state={location.state} standalone>
            Daftar
          </TextLink>
        </p>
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
          placeholder="nama@gmail.com"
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
