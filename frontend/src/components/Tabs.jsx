// Accessible tab bar: tabs = [{ id, label, badge? }]
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" aria-label="Sections" className="no-scrollbar flex gap-4 overflow-x-auto overflow-y-hidden border-b border-slate-200 sm:gap-6">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          id={`tab-${t.id}`}
          aria-selected={value === t.id}
          aria-controls={`panel-${t.id}`}
          onClick={() => onChange(t.id)}
          className={`flex shrink-0 items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition ${value === t.id ? 'border-teal-700 text-ink' : 'border-transparent text-slate-600 hover:text-ink'}`}
        >
          {t.label}
          {t.badge > 0 && <span className="rounded-sm bg-red-600 px-1.5 text-xs font-bold text-white">{t.badge}</span>}
        </button>
      ))}
    </div>
  )
}
