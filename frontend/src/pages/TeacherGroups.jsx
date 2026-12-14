import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ContributionsModal from '../components/ContributionsModal'
import EmptyState from '../components/EmptyState'
import PageState from '../components/PageState'
import StatusBadge from '../components/StatusBadge'
import UserAvatar from '../components/UserAvatar'
import { useFetch } from './useFetch'

const STATUS_FILTERS = [
  ['all', 'All'],
  ['pending_evaluation', 'Pending'],
  ['approved', 'Approved'],
  ['needs_revision', 'Needs revision'],
  ['none', 'Not submitted'],
]

export default function TeacherGroups() {
  const { data, error } = useFetch('/teacher/groups')
  const [query, setQuery] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [viewing, setViewing] = useState(null)

  const classes = useMemo(() => {
    if (!data) return []
    const map = new Map()
    data.forEach((g) => map.set(g.class_id, g.class_name))
    return Array.from(map.entries())
  }, [data])

  const filtered = useMemo(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    return data.filter((g) => {
      if (classFilter !== 'all' && String(g.class_id) !== classFilter) return false
      if (statusFilter === 'none' && g.latest_status) return false
      if (statusFilter !== 'all' && statusFilter !== 'none' && g.latest_status !== statusFilter) return false
      if (q && !`${g.group_name} ${g.project_title} ${g.class_name}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [data, query, classFilter, statusFilter])

  const totals = useMemo(() => {
    if (!data) return { students: 0, done: 0, total: 0, pending: 0 }
    return data.reduce(
      (acc, g) => ({
        students: acc.students + (g.member_count || 0),
        done: acc.done + (g.tasks_done || 0),
        total: acc.total + (g.tasks_total || 0),
        pending: acc.pending + (g.latest_status === 'pending_evaluation' ? 1 : 0),
      }),
      { students: 0, done: 0, total: 0, pending: 0 },
    )
  }, [data])

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
        {/* Desktop open editorial header */}
        <header className="hidden border-b border-slate-200 pb-6 md:block">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                Manage groups
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Track task progress, submissions, and member contributions across your classes.
              </p>
            </div>

            {data && data.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search group or project..."
                  aria-label="Search groups"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none sm:w-56"
                />
                {classes.length > 1 && (
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    aria-label="Filter by class"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-ink focus:border-teal-600 focus:outline-none"
                  >
                    <option value="all">All classes</option>
                    {classes.map(([cid, cname]) => (
                      <option key={cid} value={String(cid)}>{cname}</option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {data && (
            <dl className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <div className="flex items-baseline gap-1.5">
                <dt className="sr-only">Enrolled groups</dt>
                <dd className="font-display text-lg font-bold tabular-nums text-ink">{data.length}</dd>
                <span>group{data.length === 1 ? '' : 's'}</span>
              </div>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <dt className="sr-only">Students</dt>
                <dd className="font-display text-lg font-bold tabular-nums text-ink">{totals.students}</dd>
                <span>student{totals.students === 1 ? '' : 's'}</span>
              </div>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <dt className="sr-only">Tasks completed</dt>
                <dd className="font-display text-lg font-bold tabular-nums text-ink">
                  {totals.done}/{totals.total}
                </dd>
                <span>tasks completed</span>
              </div>
              {totals.pending > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <div className="flex items-center gap-1.5 font-medium text-amber-800">
                    <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                    <span>{totals.pending} awaiting evaluation</span>
                  </div>
                </>
              )}
            </dl>
          )}
        </header>

        <PageState data={data} error={error} />

        {/* Mobile card list matching TeacherGroupsScreen */}
        {data && (
          <div className="space-y-3 md:hidden">
            {data.length > 0 && (
              <>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search group or project..."
                  aria-label="Search groups"
                  className="w-full rounded-xl border border-[#E6EDF2] bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
                />
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                  {STATUS_FILTERS.map(([val, text]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        statusFilter === val
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-[#E6EDF2] bg-white text-slate-600'
                      }`}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </>
            )}

            {data.length === 0 ? (
              <div className="card p-4">
                <EmptyState title="No groups yet">
                  Groups enrolled in your classes will appear here.
                </EmptyState>
              </div>
            ) : filtered.length === 0 ? (
              <div className="card p-6 text-center text-sm text-slate-500">
                No groups match your current filter.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {filtered.map((g) => (
                  <li key={`${g.class_id}-${g.group_id}`} className="card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate font-display text-base font-extrabold text-ink">{g.group_name}</h2>
                      {g.latest_grade != null ? (
                        <span className="shrink-0 text-[15px] font-extrabold text-teal-600">{g.latest_grade}/100</span>
                      ) : (
                        <StatusBadge status={g.latest_status || 'pending'} />
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-teal-700">{g.project_title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {g.class_name} · {g.member_count} member{g.member_count === 1 ? '' : 's'} · {g.tasks_done}/{g.tasks_total} tasks done
                    </p>
                    <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setViewing(g)}
                        className="rounded-lg border border-teal-700/20 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800"
                      >
                        Contributions
                      </button>
                      <Link
                        to={`/teacher/classes/${g.class_id}`}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                      >
                        Open class
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Desktop card table */}
        {data && (
          <section className="hidden card overflow-hidden md:block">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:px-6">
              <h2 className="font-display text-base font-bold text-ink">
                Enrolled groups
                <span className="ml-2 font-sans text-sm font-medium tabular-nums text-slate-500">
                  {filtered.length}
                </span>
              </h2>

              {data.length > 0 && (
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by submission status">
                  {STATUS_FILTERS.map(([val, text]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        statusFilter === val
                          ? 'bg-ink text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-ink'
                      }`}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {data.length === 0 ? (
              <div className="p-6">
                <EmptyState title="No groups enrolled yet">
                  Once students enroll their groups into your classes, their progress will appear here.
                </EmptyState>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No groups match your current filter.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filtered.map((g) => {
                  const pct = g.tasks_total ? Math.round((g.tasks_done / g.tasks_total) * 100) : 0
                  return (
                    <li
                      key={g.group_id}
                      className="px-5 py-4 transition-colors hover:bg-slate-50/60 sm:px-6"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        {/* Group identity */}
                        <div className="flex min-w-0 items-center gap-3.5 lg:w-5/12">
                          <UserAvatar name={g.group_name} size={42} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/teacher/classes/${g.class_id}`}
                                className="truncate font-display text-base font-bold text-ink hover:text-teal-800 hover:underline"
                              >
                                {g.group_name}
                              </Link>
                              {g.latest_version && (
                                <span className="text-xs font-medium tabular-nums text-slate-400">
                                  v{g.latest_version}
                                </span>
                              )}
                            </div>
                            <p className="truncate text-sm text-slate-600">{g.project_title}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {g.class_name} · {g.member_count} member{g.member_count === 1 ? '' : 's'}
                              {g.latest_grade !== null && ` · Grade ${g.latest_grade}`}
                            </p>
                          </div>
                        </div>

                        {/* Task progress bar */}
                        <div className="lg:w-4/12">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="font-medium text-slate-600">Task completion</span>
                            <span className="tabular-nums text-slate-500">
                              <strong className="font-semibold text-ink">{pct}%</strong> ({g.tasks_done}/{g.tasks_total})
                            </span>
                          </div>
                          <div
                            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${g.group_name} task progress`}
                          >
                            <div
                              className="h-full rounded-full bg-teal-700 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        {/* Status + actions */}
                        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
                          {g.latest_status ? (
                            <StatusBadge status={g.latest_status} />
                          ) : (
                            <span className="text-xs text-slate-400">No submission</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewing(g)}
                            className="rounded-lg border border-teal-700/20 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                          >
                            Contributions
                          </button>
                          <Link
                            to={`/teacher/classes/${g.class_id}`}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Class
                          </Link>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}
      </div>

      <ContributionsModal
        group={viewing ? { name: viewing.group_name, project_title: viewing.project_title } : null}
        url={viewing ? `/classes/${viewing.class_id}/groups/${viewing.group_id}/contributions` : null}
        onClose={() => setViewing(null)}
      />
    </main>
  )
}
