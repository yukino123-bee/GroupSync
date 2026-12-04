import Eyebrow from './Eyebrow'

// Title row for inner pages. `eyebrow` is the small label above the title.
export default function PageHeader({ eyebrow, title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4 sm:gap-4 sm:pb-5">
      <div className="min-w-0">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="mt-1 text-2xl font-extrabold leading-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600 sm:text-base">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">{children}</div>}
    </header>
  )
}
