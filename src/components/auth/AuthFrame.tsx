import type { ReactNode } from 'react'
import illustration from '../../assets/ilustrasi-belajar-bareng.svg'
import { cn } from '../../lib/cn'
import { Card, Logo } from '../ui'

const signup = ['Buat akun', 'Verifikasi email', 'Lengkapi profil']
const panels = {
  masuk: {
    badge: 'Belajar bareng 📚',
    title: 'Lanjut belajar bareng grupmu',
    description: 'Sesi online terjadwal, jalur belajar, dan GlooAI dalam satu aplikasi.',
    steps: ['Masuk ke akunmu', 'Pilih grup belajar', 'Ikut sesi online'],
    active: 1,
  },
  daftar: {
    badge: 'Gratis untuk 16 tahun ke atas 🎓',
    title: 'Mulai perjalanan belajarmu',
    description: 'Tiga langkah singkat untuk menyiapkan akunmu.',
    steps: signup,
    active: 1,
  },
  verify: {
    badge: 'Langkah 2 dari 3 ✉️',
    title: 'Cek emailmu dulu',
    description: 'Kami kirim link verifikasi. Sementara itu kamu bisa lihat-lihat grup publik.',
    steps: signup,
    active: 2,
  },
  reset: {
    badge: 'Pemulihan akun 🔑',
    title: 'Atur ulang passwordmu',
    description: 'Kirim link pemulihan, buka email, lalu buat password baru.',
    steps: ['Kirim link', 'Buka email', 'Password baru'],
    active: 1,
  },
  onboarding: {
    badge: 'Langkah 3 dari 3 🎒',
    title: 'Kenalan sebentar, yuk',
    description: 'Isi profil singkat supaya GlooMeet bisa menyarankan grup dan jalur belajar yang pas.',
    steps: signup,
    active: 3,
  },
}

export type AuthPanel = keyof typeof panels

export function AuthFrame({ panel, children }: { panel: AuthPanel; children: ReactNode }) {
  const { badge, title, description, steps, active } = panels[panel]
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[46fr_54fr] lg:gap-6 lg:p-6">
      <aside className="sticky top-6 hidden h-[calc(100svh-12*var(--spacing))] min-h-128 flex-col gap-5 self-start rounded-sheet bg-linear-to-br from-white via-acc to-acc from-[-85%] p-6 text-acc-ink lg:flex">
        <Logo className="text-acc-ink" />
        <img src={illustration} alt="" className="min-h-0 w-full flex-1 object-contain" />
        <div className="flex flex-col items-start gap-3">
          <span className="rounded-pill bg-white/75 px-3.5 py-2 text-caption font-medium">{badge}</span>
          <h2 className="m-0 font-display text-display font-medium tracking-display">{title}</h2>
          <p className="m-0 text-body">{description}</p>
        </div>
        <ol className="m-0 grid list-none grid-cols-3 gap-3 p-0">
          {steps.map((label, index) => (
            <Card
              key={label}
              as="li"
              padding="sm"
              aria-current={index + 1 === active ? 'step' : undefined}
              className={cn(
                'flex min-h-21 flex-col gap-2 rounded-tile text-label font-medium text-acc-ink',
                index + 1 === active ? 'bg-white' : 'bg-white/25 shadow-none',
              )}
            >
              <span aria-hidden className={cn(
                'num grid size-6 place-items-center rounded-pill text-caption',
                index + 1 === active ? 'bg-acc' : 'bg-acc-ink text-white',
              )}>{index + 1}</span>
              {label}
            </Card>
          ))}
        </ol>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:rounded-sheet lg:bg-surface lg:px-5 lg:py-3 lg:shadow-soft">
        {children}
      </div>
    </div>
  )
}
