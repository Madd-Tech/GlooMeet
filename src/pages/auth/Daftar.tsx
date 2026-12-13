import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AuthScreen } from '../../components/auth/AuthScreen'
import { FormMessage } from '../../components/auth/FormMessage'
import { TextLink } from '../../components/auth/TextLink'
import { Button, Checkbox, Input } from '../../components/ui'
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
      title="Daftar akun"
      intro="Buat akun dengan email. Setelah verifikasi email, kamu lengkapi profil di langkah berikutnya."
      footer={
        <p className="m-0">
          Sudah punya akun?{' '}
          <TextLink to="/masuk" state={location.state} standalone>
            Masuk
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
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="Minimal 8 karakter, berisi huruf dan angka."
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
              Aku setuju dengan{' '}
              <TextLink to="/syarat" target="_blank" rel="noopener">
                Syarat Layanan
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
          Buat akun
        </Button>
      </form>
    </AuthScreen>
  )
}
