import { useState } from 'react'
import { AuthScreen } from '../../components/auth/AuthScreen'
import { FormMessage } from '../../components/auth/FormMessage'
import { Button, Input } from '../../components/ui'
import { sendResetEmail } from '../../features/auth/authActions'
import { authErrorField, authErrorMessage } from '../../features/auth/authErrors'
import { cooldownKeys } from '../../features/auth/cooldown'
import { useCooldown } from '../../features/auth/useCooldown'
import { useForm } from '../../features/auth/useForm'
import { validateEmail } from '../../features/auth/validation'

export default function LupaPassword() {
  const cooldown = useCooldown(cooldownKeys.resetPassword)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm({ email: '' }, { email: validateEmail })

  const onSubmit = form.handleSubmit(async ({ email }) => {
    if (submitting || cooldown.active) return
    setSubmitting(true)
    setFormError(null)
    try {
      await sendResetEmail(email)
      cooldown.start()
      setSent(true)
    } catch (error) {
      if (authErrorField(error) === 'email') form.setFieldError('email', authErrorMessage(error))
      else setFormError(authErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  })

  const sendLabel = sent ? 'Kirim lagi' : 'Kirim link reset'

  return (
    <AuthScreen
      title="Lupa password"
      back="/masuk"
      backLabel="Kembali ke Masuk"
      intro="Masukkan email akunmu. Kami kirim link untuk membuat password baru."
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
        <FormMessage tone="success">
          {sent && 'Kalau email itu terdaftar, link reset sudah kami kirim. Cek juga folder spam ya.'}
        </FormMessage>
        <FormMessage tone="error">{formError}</FormMessage>
        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={submitting}
          disabled={cooldown.active}
          variant={sent ? 'secondary' : 'primary'}
        >
          {cooldown.active ? `${sendLabel} (${cooldown.remaining} dtk)` : sendLabel}
        </Button>
        <Button to="/masuk" size="lg" fullWidth variant={sent ? 'primary' : 'ghost'}>
          Kembali ke Masuk
        </Button>
      </form>
    </AuthScreen>
  )
}
