import { Link } from 'react-router-dom'
import SpotlightCard from './reactbits/SpotlightCard'

const THEMES = {
  teal: {
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-100',
    glow: 'rgba(13, 148, 136, 0.18)',
  },
  sky: {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-100',
    glow: 'rgba(2, 132, 199, 0.18)',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-100',
    glow: 'rgba(217, 119, 6, 0.18)',
  },
  violet: {
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    border: 'border-violet-100',
    glow: 'rgba(124, 58, 237, 0.18)',
  },
}

// A number, its label, an optional icon, and subtext. With `to` the whole card links to the matching page.
export default function StatCard({ label, value, to, icon: Icon, color = 'teal', hint }) {
  const t = THEMES[color] || THEMES.teal

  const body = (
    <SpotlightCard
      theme="light"
      intensity={0.22}
      spotlightColor={t.glow}
      className="!rounded-xl !p-5 sm:!p-6 border border-slate-200/80 bg-white shadow-xs transition-all duration-200 hover:shadow-md hover:border-slate-300"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
        {Icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${t.bg} ${t.text} ${t.border}`}>
            <Icon />
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-5xl">
        {value}
      </p>
      {hint && (
        <p className="mt-2.5 truncate text-xs font-medium text-slate-500">
          {hint}
        </p>
      )}
    </SpotlightCard>
  )

  return to ? (
    <Link to={to} className="group block rounded-xl transition duration-200 hover:-translate-y-1" aria-label={`${label}: ${value}`}>
      {body}
    </Link>
  ) : body
}
