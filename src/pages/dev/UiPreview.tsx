import { useState, type ReactNode } from 'react'
import { ArrowRight, Bell, CalendarPlus, Moon, Plus, Search, Sun, Trash2, Video } from 'lucide-react'
import { PageHeader, ThemeToggle } from '../../components/layout'
import {
  Avatar,
  Button,
  Card,
  CardDivider,
  Checkbox,
  Chip,
  IconButton,
  Input,
  Logo,
  RadioCard,
  Select,
  Sheet,
  Switch,
  Textarea,
} from '../../components/ui'
import { useTheme } from '../../hooks/useTheme'

// Halaman acuan visual komponen. Hanya terdaftar saat `npm run dev` (lihat router.tsx).

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 text-title">{title}</h2>
      {children}
    </section>
  )
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>
}

const SWATCHES = [
  ['bg', 'bg-bg'],
  ['surface', 'bg-surface'],
  ['surface-2', 'bg-surface-2'],
  ['chip', 'bg-chip'],
  ['track', 'bg-track'],
  ['line', 'bg-line'],
  ['edge', 'bg-edge'],
  ['muted', 'bg-muted'],
  ['ink', 'bg-ink'],
  ['inkbox', 'bg-inkbox'],
  ['pill', 'bg-pill'],
  ['acc', 'bg-acc'],
  ['hl-soft', 'bg-hl-soft'],
  ['red', 'bg-red'],
  ['err', 'bg-err'],
  ['err-bg', 'bg-err-bg'],
] as const

const INTERESTS = ['Basis Data', 'React', 'UTBK Saintek', 'IELTS', 'Akuntansi']

function Showcase({ theme }: { theme: 'light' | 'dark' }) {
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<string[]>(['React'])
  const [tags, setTags] = useState(['Basis Data', 'SQL', 'Kalkulus'])
  const [sheetOpen, setSheetOpen] = useState(false)
  const [email, setEmail] = useState('alya@')
  const [clicks, setClicks] = useState(0)
  const [notif, setNotif] = useState(true)

  const emailError = email.includes('@') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)

  return (
    <div
      data-theme={theme}
      className="flex min-w-0 flex-col gap-8 rounded-sheet bg-bg p-5 text-ink ring-1 ring-line"
    >
      <p className="m-0 text-label font-semibold tracking-wide text-muted uppercase">
        Mode {theme === 'light' ? 'terang' : 'gelap'}
      </p>

      <Section title="PageHeader">
        <div className="-mx-5 flex flex-col gap-2">
          <PageHeader
            title="Jadwal"
            subtitle="Kamis, 10 Desember 2026"
            actions={
              <>
                <IconButton variant="surface" label="Notifikasi" icon={<Bell aria-hidden />} />
                <Avatar name="Alya Larasati" />
              </>
            }
          />
          <PageHeader title="Jelajah grup" back backLabel="Kembali ke Jadwal" />
        </div>
      </Section>

      <Section title="Logo & tema">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <Logo withName={false} />
      </Section>

      <Section title="Tipografi">
        <div className="flex flex-col gap-1">
          <span className="font-display text-display font-semibold num">12 sesi</span>
          <span className="font-display text-h1 font-semibold">Jadwal</span>
          <span className="font-display text-h2 font-semibold">Jelajah grup</span>
          <span className="text-title font-semibold">Judul kartu</span>
          <span className="text-body">Teks isi 15px untuk paragraf dan field.</span>
          <span className="text-small text-muted">Teks kecil 14px, warna muted.</span>
          <span className="text-caption text-muted">Caption 12,5px untuk hint.</span>
        </div>
      </Section>

      <Section title="Warna token">
        <div className="grid grid-cols-4 gap-2">
          {SWATCHES.map(([name, cls]) => (
            <div key={name} className="flex flex-col gap-1">
              <span className={`h-10 rounded-tile ring-1 ring-line ${cls}`} />
              <span className="text-caption text-muted">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Button">
        <Row>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" leftIcon={<Trash2 aria-hidden />}>
            Hapus
          </Button>
        </Row>
        <Row>
          <Button variant="link" size="sm">
            Ganti email
          </Button>
          <Button variant="secondary" disabled>
            Kirim ulang dalam 0:28
          </Button>
        </Row>
        <Row>
          <Button size="sm">Kecil</Button>
          <Button size="md">Sedang</Button>
          <Button size="lg">Besar</Button>
        </Row>
        <Row>
          <Button leftIcon={<Video aria-hidden />}>Check-in &amp; buka Meet</Button>
          <Button variant="secondary" rightIcon={<ArrowRight aria-hidden />}>
            Lanjut
          </Button>
        </Row>
        <Row>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true)
              window.setTimeout(() => setLoading(false), 1500)
            }}
          >
            {loading ? 'Menyimpan…' : 'Simpan (coba klik)'}
          </Button>
          <Button disabled>Nonaktif</Button>
          <Button to="/jadwal" variant="secondary">
            Link ke Jadwal
          </Button>
        </Row>
        <Button fullWidth size="lg" leftIcon={<CalendarPlus aria-hidden />}>
          Buat sesi belajar
        </Button>
        <Row>
          <IconButton label="Cari" icon={<Search aria-hidden />} />
          <IconButton label="Tambah" icon={<Plus aria-hidden />} variant="surface" />
        </Row>
      </Section>

      <Section title="Card">
        <Card>
          <p className="m-0 text-body font-semibold">Kartu default</p>
          <p className="m-0 text-small text-muted">Permukaan putih, sudut 24px, bayangan halus.</p>
        </Card>
        <Card variant="ticket">
          <span className="text-caption text-muted">Sesi online · Basis Data Santai</span>
          <span className="text-title font-semibold">Latihan soal normalisasi</span>
          <CardDivider />
          <span className="text-small num">Kam, 17 Des · 19.00–20.30</span>
        </Card>
        <Card variant="ticket" tone="strong">
          <span className="text-caption opacity-80">Sesi berikutnya</span>
          <span className="text-title font-semibold">Bedah soal UTBK bareng</span>
          <CardDivider />
          <span className="text-small num">Sab, 19 Des · 09.00–10.30</span>
        </Card>
        <Card onClick={() => setClicks((c) => c + 1)}>
          <p className="m-0 text-body font-semibold">Kartu interaktif (button)</p>
          <p className="m-0 text-small text-muted">Diklik {clicks} kali. Coba Tab + Enter.</p>
        </Card>
        <Card to="/grup" variant="ticket">
          <span className="text-body font-semibold">Kartu tiket sebagai link</span>
          <span className="text-small text-muted">Ke /grup</span>
        </Card>
      </Section>

      <Section title="Chip">
        <Row>
          <Chip>Basis Data</Chip>
          <Chip>Kuliah</Chip>
          <Chip variant="student" />
          <Chip variant="ai" />
        </Row>
        <div role="group" aria-label="Filter topik" className="flex flex-wrap gap-2">
          {INTERESTS.map((t) => (
            <Chip
              key={t}
              selected={filters.includes(t)}
              onSelectedChange={(on) =>
                setFilters((f) => (on ? [...f, t] : f.filter((x) => x !== t)))
              }
            >
              {t}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Tag minat" className="flex flex-wrap gap-2">
          {INTERESTS.slice(0, 3).map((t, i) => (
            <Chip key={t} shape="tag" selected={i === 0} onSelectedChange={() => {}}>
              {t}
            </Chip>
          ))}
          <Chip shape="tag" selected={false} disabled>
            Penuh
          </Chip>
        </div>
        <Row>
          {tags.map((t) => (
            <Chip key={t} onRemove={() => setTags((all) => all.filter((x) => x !== t))}>
              {t}
            </Chip>
          ))}
          {tags.length === 0 && (
            <Button size="sm" variant="ghost" onClick={() => setTags(['Basis Data', 'SQL', 'Kalkulus'])}>
              Kembalikan tag
            </Button>
          )}
        </Row>
      </Section>

      <Section title="Avatar">
        <Row>
          <Avatar name="Alya Larasati" size="xs" />
          <Avatar name="Alya Larasati" size="sm" />
          <Avatar name="Alya Larasati" size="md" status="online" />
          <Avatar name="Alya Larasati" size="lg" status="offline" />
        </Row>
        <Row>
          <Avatar name="Dimas" />
          <Avatar name="Sari Wulandari" />
          <Avatar name="Budi Santoso" />
          <Avatar name="Rina" />
          <Avatar name="Basis Data Santai" shape="rounded" />
          <Avatar name="Gambar rusak" src="/tidak-ada.png" />
        </Row>
        <Row>
          <Avatar name="GlooAI" variant="glooai" size="sm" />
          <Avatar name="GlooAI" variant="glooai" size="md" />
          <Avatar name="GlooAI" variant="glooai" size="lg" />
        </Row>
      </Section>

      <Section title="Input">
        <Input label="Nama lengkap" placeholder="mis. Alya Larasati" autoComplete="name" />
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          hint="Kami kirim tautan verifikasi ke email ini."
          error={emailError ? 'Format email belum benar, contoh: nama@gmail.com' : undefined}
        />
        <Input label="Kata sandi" type="password" hint="Minimal 8 karakter." />
        <Input label="Asal sekolah atau kampus" optional />
        <Input label="Nonaktif" disabled value="Tidak bisa diubah" readOnly />
        <Textarea
          label="Deskripsi grup"
          placeholder="Ceritakan apa yang dipelajari dan kapan biasanya sesi."
          hint="Maksimal 300 karakter."
        />
        <Select label="Bulan" placeholder="Pilih bulan" defaultValue="">
          <option value="1">Januari</option>
          <option value="2">Februari</option>
        </Select>
        <Select label="Tahun" placeholder="Tahun" error="Pilih tahun lahirmu." defaultValue="" />
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-1.5 p-0 text-label font-medium">Jenjang sekarang</legend>
          <RadioCard name={`jenjang-${theme}`} title="SMA/SMK" description="Atau sederajat" defaultChecked />
          <RadioCard name={`jenjang-${theme}`} title="Kuliah" description="D3, S1, atau lebih tinggi" />
          <RadioCard name={`jenjang-${theme}`} title="Nonaktif" disabled />
        </fieldset>
        <Checkbox label="Ingatkan aku 15 menit sebelum sesi" defaultChecked />
        <Checkbox
          label="Aku setuju dengan Syarat & Kebijakan Privasi"
          error="Centang dulu untuk melanjutkan."
        />
        <Checkbox label="Nonaktif" disabled />
        <Switch
          label="Notifikasi"
          description="Pengingat sesi dan pesan baru."
          checked={notif}
          onCheckedChange={setNotif}
        />
        <Switch label="Nonaktif" checked disabled />
      </Section>

      <Section title="Sheet">
        <Button variant="secondary" onClick={() => setSheetOpen(true)}>
          Buka sheet
        </Button>
        <Sheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Filter topik"
          description="Pilih satu atau lebih topik."
          footer={
            <>
              <Button variant="secondary" onClick={() => setFilters([])}>
                Reset
              </Button>
              <Button onClick={() => setSheetOpen(false)}>Terapkan</Button>
            </>
          }
        >
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((t) => (
              <Chip
                key={t}
                selected={filters.includes(t)}
                onSelectedChange={(on) =>
                  setFilters((f) => (on ? [...f, t] : f.filter((x) => x !== t)))
                }
              >
                {t}
              </Chip>
            ))}
          </div>
        </Sheet>
      </Section>
    </div>
  )
}

export default function UiPreview() {
  const { theme, preference, toggleTheme } = useTheme()
  return (
    <div className="mx-auto flex max-w-[1080px] flex-col gap-6 px-4 py-6">
      <header className="flex items-center gap-3">
        <div className="flex-1">
          <h1 className="m-0 text-h1">Komponen UI</h1>
          <p className="m-0 text-small text-muted">
            Acuan visual Batch 0. Tema aplikasi: {theme}
            {preference === 'system' ? ' (ikut perangkat)' : ''}.
          </p>
        </div>
        <IconButton
          variant="surface"
          label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          icon={theme === 'dark' ? <Sun aria-hidden /> : <Moon aria-hidden />}
          onClick={toggleTheme}
        />
      </header>
      <div className="grid gap-6 md:grid-cols-2">
        <Showcase theme="light" />
        <Showcase theme="dark" />
      </div>
    </div>
  )
}
