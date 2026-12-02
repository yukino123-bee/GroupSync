import { Link } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import UserAvatar from '../components/UserAvatar'

export default function GroupProgressList({ groups }) {
  if (groups.length === 0) return <p className="text-sm text-slate-500">No groups are enrolled in your classes yet.</p>
  return (
    <ul className="divide-y divide-slate-100">
      {groups.map((g) => {
        const pct = g.tasks_total ? Math.round((g.tasks_done / g.tasks_total) * 100) : 0
        return (
          <li key={g.group_id} className="py-3.5 first:pt-0 last:pb-0 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <UserAvatar name={g.group_name} size={32} />
                <div className="min-w-0">
                  <Link to={`/teacher/classes/${g.class_id}`} className="truncate font-semibold text-ink hover:text-teal-800 hover:underline">
                    {g.group_name}
                  </Link>
                  <p className="truncate text-xs text-slate-500">
                    {g.class_name} · {g.project_title} · {g.member_count} member{g.member_count === 1 ? '' : 's'}
                    {g.latest_grade !== null && ` · Grade ${g.latest_grade}`}
                  </p>
                </div>
              </div>
              {g.latest_status && <StatusBadge status={g.latest_status} />}
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${g.group_name} task progress`}
              >
                <div className="h-full rounded-full bg-teal-700" style={{ width: `${pct}%` }} />
              </div>
              <span className="shrink-0 text-xs tabular-nums text-slate-500">
                <strong className="font-semibold text-ink">{pct}%</strong> ({g.tasks_done}/{g.tasks_total})
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
