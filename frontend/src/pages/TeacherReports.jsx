import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import PageState from '../components/PageState'
import StatusBadge from '../components/StatusBadge'
import { useFetch } from './useFetch'

export default function TeacherReports() {
  const { data, error } = useFetch('/teacher/groups')
  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader title="Reports" subtitle="Task completion, project versions and grades per group." />
        <PageState data={data} error={error} />
        {data?.length === 0 && <EmptyState title="Nothing to report yet">Groups enrolled in your classes will appear here.</EmptyState>}
        {data?.length > 0 && (
          <>
            {/* Mobile card list matching mobile app layout */}
            <ul className="space-y-3 md:hidden">
              {data.map((g) => (
                <li key={g.group_id} className="card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-bold text-ink">{g.group_name}</p>
                      <p className="truncate text-xs text-slate-500">{g.class_name}</p>
                    </div>
                    {g.latest_grade !== null ? (
                      <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-extrabold text-teal-800">
                        {g.latest_grade}/100
                      </span>
                    ) : g.latest_status ? (
                      <StatusBadge status={g.latest_status} />
                    ) : (
                      <span className="text-xs text-slate-400">No submission</span>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                    <span>{g.member_count} member{g.member_count === 1 ? '' : 's'} · {g.tasks_done}/{g.tasks_total} tasks</span>
                    {g.latest_version && (
                      <span className="font-semibold text-teal-700">v{g.latest_version}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop table */}
            <div tabIndex={0} role="region" aria-label="Group report table" className="hidden overflow-x-auto card md:block">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="bg-sheet/50 text-xs uppercase tracking-wide text-teal-900">
                  <tr>
                    {['Class', 'Group', 'Members', 'Tasks done', 'Latest version', 'Grade'].map((h) => <th key={h} scope="col" className="p-4">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {data.map((g) => (
                    <tr key={g.group_id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-4">{g.class_name}</td>
                      <td className="p-4 font-semibold text-ink">{g.group_name}</td>
                      <td className="p-4">{g.member_count}</td>
                      <td className="p-4">{g.tasks_done}/{g.tasks_total}</td>
                      <td className="p-4">{g.latest_version ? <span className="flex items-center gap-2">v{g.latest_version} <StatusBadge status={g.latest_status} /></span> : '—'}</td>
                      <td className="p-4 font-semibold">{g.latest_grade !== null ? `${g.latest_grade}/100` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
