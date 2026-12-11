import { Link } from 'react-router-dom'

type Props = {
  title: string
  route: string
  desc: string
  links?: { label: string; to: string }[]
}

// Kerangka sementara. Ganti isi halaman ini saat mulai mengerjakan UI-nya.
export default function Placeholder({ title, route, desc, links = [] }: Props) {
  return (
    <section className="ph">
      <p className="ph-route">{route}</p>
      <h1>{title}</h1>
      <p>{desc}</p>
      {links.length > 0 && (
        <ul className="ph-links">
          {links.map((l) => (
            <li key={l.to + l.label}>
              <Link to={l.to}>{l.label}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
