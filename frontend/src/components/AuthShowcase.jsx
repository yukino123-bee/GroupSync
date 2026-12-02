import Avatar from './Avatar'

const REVISIONS = [
  ['Revision 3 · Maya R.', '10:42 AM', 0],
  ['Revision 2 · Jun T.', '9:15 AM', 1],
  ['Revision 1 · Ana L.', 'Yesterday', 2],
]

// Static preview of what the product does; not real data
export default function AuthShowcase() {
  return (
    <aside className="relative hidden overflow-hidden rounded-3xl bg-panel p-10 xl:px-16 xl:py-8 lg:flex lg:flex-col lg:justify-center" aria-hidden="true">
      <svg className="gs-float absolute -right-10 -top-16 h-72 w-72 text-teal-300/50" viewBox="0 0 40 56" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M30 6v34a10 10 0 0 1-20 0V14a6 6 0 0 1 12 0v26" />
      </svg>
      <svg className="gs-float absolute -bottom-20 -left-6 h-80 w-80 rotate-12 text-teal-300/40 [animation-delay:-4s]" viewBox="0 0 40 56" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M30 6v34a10 10 0 0 1-20 0V14a6 6 0 0 1 12 0v26" />
      </svg>

      <div className="relative max-w-2xl">
        <h2 className="gs-rise text-4xl font-bold leading-tight tracking-tight text-ink xl:text-5xl">
          Every task. Every revision. Every contributor.
        </h2>
        <p className="gs-rise mt-3 max-w-lg text-lg text-slate-600" style={{ animationDelay: '0.15s' }}>
          Academic group projects, organized, transparent and accountable.
        </p>

        <div className="gs-rise mt-6 rounded-2xl bg-white p-4 shadow-lg" style={{ animationDelay: '0.3s' }}>
          <div className="flex justify-between text-xs">
            <span className="font-semibold uppercase tracking-wide text-teal-700">Task</span>
            <span className="text-slate-500">Due Friday</span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <Avatar look={0} size={48} />
            <div>
              <p className="text-base font-semibold text-ink">Literature review</p>
              <p className="text-xs text-slate-500">Assigned to Maya R.</p>
            </div>
          </div>
          <div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-2 w-[72%] rounded-full bg-teal-700" /></div>
        </div>

        <div className="gs-rise ml-8 mt-3 rounded-2xl bg-white p-4 shadow-lg" style={{ animationDelay: '0.45s' }}>
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Revision history</p>
          <ul className="mt-2 space-y-2">
            {REVISIONS.map(([who, when, look]) => (
              <li key={who} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-3"><Avatar look={look} size={32} />{who}</span>
                <span className="text-xs text-slate-500">{when}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="gs-rise ml-3 mt-3 flex items-center gap-4 rounded-2xl bg-white p-4 shadow-lg" style={{ animationDelay: '0.6s' }}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="9" r="5" /><path d="m9.5 9 1.8 1.8L14.5 7.5M8.5 13.5 7 21l5-2.5 5 2.5-1.5-7.5" /></svg>
          </span>
          <div>
            <p className="font-semibold text-ink">Graded by your teacher</p>
            <p className="text-sm text-slate-500">Clear structure. Strengthen the conclusion.</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
