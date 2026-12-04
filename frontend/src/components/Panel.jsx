import { Link } from 'react-router-dom'

// A titled block. `count` shows next to the title; `to`/`linkText` add a "view all" link.
export default function Panel({ title, count, to, linkText = 'View all', action, icon: Icon, children }) {
  return (
    <section className="card p-4 transition-shadow duration-200 hover:shadow-sm sm:p-6">
      <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:mb-4 sm:gap-3 sm:pb-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {Icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Icon />
            </span>
          )}
          <h2 className="flex min-w-0 items-center gap-2 truncate font-display text-base font-bold text-ink sm:text-lg">
            <span className="truncate">{title}</span>
            {count > 0 && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {count}
              </span>
            )}
          </h2>
        </div>
        {to ? (
          <Link to={to} className="group flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 sm:text-sm">
            <span>{linkText}</span>
            <span className="transition-transform group-hover:translate-x-0.5" aria-hidden="true">→</span>
          </Link>
        ) : action}
      </div>
      {children}
    </section>
  )
}
