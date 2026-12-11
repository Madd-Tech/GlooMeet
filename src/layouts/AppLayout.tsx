import { NavLink, Outlet } from 'react-router-dom'

const TABS = [
  { to: '/jadwal', label: 'Jadwal' },
  { to: '/pesan', label: 'Pesan' },
  { to: '/glooai', label: 'GlooAI' },
  { to: '/belajar', label: 'Belajar' },
  { to: '/profil', label: 'Profil' },
]

export default function AppLayout() {
  return (
    <div className="layout-app">
      <main className="layout-main">
        <Outlet />
      </main>
      <nav className="tabbar" aria-label="Navigasi utama">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to}>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
