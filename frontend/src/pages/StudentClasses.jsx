import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import PageState from '../components/PageState'
import UserAvatar from '../components/UserAvatar'
import { useFetch } from './useFetch'

export default function StudentClasses() {
  const { data, error } = useFetch('/student/classes')
  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-4 md:space-y-6">
        <div className="hidden md:block">
          <PageHeader title="My classes" subtitle="Classes your groups are enrolled in." />
        </div>
        <PageState data={data} error={error} />
        {data?.length === 0 && (
          <EmptyState title="No classes yet">Your groups aren't enrolled in a class. The group leader can enroll a group with a Class ID from your teacher.</EmptyState>
        )}

        {/* Mobile card list matching StudentClassesScreen */}
        <ul className="space-y-2.5 md:hidden">
          {data?.map((c) => (
            <li key={`${c.class_id}-${c.group_id}`} className="card p-4">
              <h2 className="font-display text-base font-extrabold text-ink">{c.name}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {c.academic_year} · {c.year_level}{c.section ? ` (${c.section})` : ''}
              </p>
              <p className="mt-1 text-xs text-slate-500">Teacher: {c.teacher_name}</p>
              <Link
                to={`/student/groups/${c.group_id}`}
                className="mt-2 inline-block text-xs font-bold text-teal-700 hover:underline"
              >
                Enrolled via: {c.group_name}
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop card grid */}
        <ul className="hidden gap-5 sm:grid-cols-2 md:grid">
          {data?.map((c) => (
            <li key={`${c.class_id}-${c.group_id}`} className="overflow-hidden card">
              <div className="bg-sheet/60 px-5 py-4">
                <h2 className="text-lg font-bold text-ink">{c.name}</h2>
                <p className="text-sm text-slate-600">{c.academic_year} · {c.year_level}{c.section && ` · Section ${c.section}`}</p>
              </div>
              <div className="flex items-center justify-between gap-3 p-5 text-sm">
                <span className="flex items-center gap-3"><UserAvatar name={c.teacher_name} size={36} /><span><span className="block text-xs text-slate-500">Teacher</span>{c.teacher_name}</span></span>
                <Link to={`/student/groups/${c.group_id}`} className="rounded bg-teal-700 px-3.5 py-2 font-semibold text-white hover:bg-teal-800">{c.group_name}</Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
