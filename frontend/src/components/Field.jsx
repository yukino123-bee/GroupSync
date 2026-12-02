import { useId } from 'react'

// Labelled input. Optional `icon` (left) and `right` (e.g. a show/hide button) sit inside the box.
// `right` stays outside the <label> so it doesn't leak into the input's accessible name.
export default function Field({ label, icon, right, ...props }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-base font-medium text-slate-700">{label}</label>
      <div className="relative mt-1">
        {icon && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-700">{icon}</span>}
        <input
          id={id}
          {...props}
          className={`w-full rounded-xl border border-slate-300 bg-white py-3 text-base text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100 ${icon ? 'pl-11' : 'pl-3.5'} ${right ? 'pr-11' : 'pr-3.5'}`}
        />
        {right && <span className="absolute right-2 top-1/2 -translate-y-1/2">{right}</span>}
      </div>
    </div>
  )
}
