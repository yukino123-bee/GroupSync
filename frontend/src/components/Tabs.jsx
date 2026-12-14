// Accessible tab bar: mobile uses pill buttons matching the mobile app; desktop uses underline tabs
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Sections"
      className="no-scrollbar flex gap-2 overflow-x-auto overflow-y-hidden pb-0.5 md:gap-6 md:border-b md:border-slate-200 md:pb-0"
    >
      {tabs.map((t) => {
        const active = value === t.id
        return (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={active}
            aria-controls={`panel-${t.id}`}
            onClick={() => onChange(t.id)}
            className={`flex shrink-0 items-center gap-2 transition md:rounded-none md:border-0 md:border-b-2 md:bg-transparent md:px-0 md:pb-3 md:text-sm md:font-semibold ${
              active
                ? 'rounded-[10px] border border-teal-600 bg-teal-600 px-3.5 py-2 text-xs font-bold text-white md:border-teal-700 md:text-ink'
                : 'rounded-[10px] border border-[#E6EDF2] bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:text-ink md:border-transparent'
            }`}
          >
            {t.label}
            {t.badge > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none md:rounded-sm md:py-0 ${
                  active ? 'bg-white/25 text-white md:bg-red-600' : 'bg-red-600 text-white'
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
