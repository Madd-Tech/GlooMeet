import { useEffect, useRef, type FormEvent } from 'react'
import { FormMessage } from '../../components/auth/FormMessage'
import { OnboardingHeader } from '../../components/onboarding/OnboardingHeader'
import {
  StepConsents,
  StepGuidelines,
  StepInterests,
  StepParent,
  StepProfile,
} from '../../components/onboarding/OnboardingSteps'
import { RejectedScreen } from '../../components/onboarding/RejectedScreen'
import { Button } from '../../components/ui'
import { STEP_TITLES } from '../../features/onboarding/onboardingContent'
import { useOnboarding } from '../../features/onboarding/useOnboarding'

const TOTAL_STEPS = 4

export default function Onboarding() {
  const ob = useOnboarding()
  const { step, sub, answers } = ob.state
  const headingRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  // Pindah langkah: fokus ke judul dan gulir ke atas, supaya pembaca layar ikut.
  const viewKey = `${step}-${sub ?? ''}`
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0 })
    headingRef.current?.focus()
  }, [viewKey])

  if (sub === 'rejected') {
    return <RejectedScreen leaving={ob.leaving} onLeave={ob.leaveRejected} onEdit={ob.back} />
  }

  const [title, subtitle] = STEP_TITLES[sub === 'parent' ? 'parent' : step]
  const stepProps = { answers, errors: ob.errors, update: ob.update }
  const isLast = step === 4

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLast) {
      void ob.finish()
      return
    }
    const form = event.currentTarget
    const fields = Object.keys(ob.next())
    if (fields.length === 0) return
    // Fokus ke isian pertama yang salah setelah error dirender.
    requestAnimationFrame(() => {
      const target = form.querySelector<HTMLElement>(
        fields.map((f) => `[name="${f}"], [data-field="${f}"] button:not(:disabled)`).join(', '),
      )
      target?.focus()
    })
  }

  return (
    <>
      <OnboardingHeader step={step} total={TOTAL_STEPS} onBack={step > 1 ? ob.back : undefined} />
      <form noValidate onSubmit={submit} className="flex flex-1 flex-col">
        {/* key: setiap langkah dipasang ulang, jadi transisi masuk (muncul + naik sedikit)
            berjalan lagi. Transisi mati sendiri saat prefers-reduced-motion. */}
        <div
          key={viewKey}
          className="flex flex-1 flex-col gap-5 px-6 pt-5 pb-6 transition-[opacity,translate] duration-(--dur-slow) ease-emphasized starting:translate-y-1.5 starting:opacity-0"
        >
          <div className="flex flex-col gap-2">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="m-0 font-display text-h1 font-medium tracking-display text-balance text-ink"
            >
              {title}
            </h1>
            <p className="m-0 text-body text-pretty text-muted">{subtitle}</p>
          </div>

          {step === 1 && <StepConsents {...stepProps} />}
          {step === 2 && sub === null && <StepProfile {...stepProps} />}
          {step === 2 && sub === 'parent' && <StepParent {...stepProps} />}
          {step === 3 && <StepInterests answers={answers} errors={ob.errors} onToggle={ob.toggleInterest} />}
          {step === 4 && <StepGuidelines />}
        </div>

        <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-bg px-6 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)] lg:bg-surface">
          <FormMessage tone="error">{isLast ? ob.saveError : null}</FormMessage>
          <Button type="submit" size="lg" fullWidth loading={isLast && ob.saving}>
            {isLast ? (ob.saveError ? 'Coba lagi' : 'Saya setuju') : 'Lanjut'}
          </Button>
        </footer>
      </form>
    </>
  )
}
