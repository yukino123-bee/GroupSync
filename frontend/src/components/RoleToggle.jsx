import { BoardIcon, BookIcon } from './icons'

const OPTIONS = [['student', 'Student', <BookIcon key="book" />], ['teacher', 'Teacher', <BoardIcon key="board" />]]

// Segmented control built on real radio inputs, so keyboard and screen readers work
export default function RoleToggle({ value, onChange }) {
  return (
    <fieldset className="grid grid-cols-2 gap-1 rounded-2xl bg-panel p-1">
      <legend className="sr-only">Account type</legend>
      {OPTIONS.map(([role, label, icon]) => (
        <label
          key={role}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-base font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-600 ${value === role ? 'bg-white text-ink shadow' : 'text-slate-500 hover:text-ink'}`}
        >
          <input type="radio" name="role" value={role} checked={value === role} onChange={() => onChange(role)} className="sr-only" />
          <span className="text-teal-700">{icon}</span>
          {label}
        </label>
      ))}
    </fieldset>
  )
}
