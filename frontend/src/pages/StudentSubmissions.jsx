import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import PageState from '../components/PageState'
import StatusBadge from '../components/StatusBadge'
import UserAvatar from '../components/UserAvatar'
import { download } from './download'
import { errorText } from './errorText'
import { useFetch } from './useFetch'

const kb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)
const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

const FILTERS = [
  ['all', 'All'],
  ['pending_evaluation', 'Pending'],
  ['approved', 'Approved'],
  ['needs_revision', 'Needs revision'],
]

export default function StudentSubmissions() {
  const { data, error } = useFetch('/student/submissions')
  const [statusFilter, setStatusFilter] = useState('all')
  const [openIds, setOpenIds] = useState({})
  const [dlError, setDlError] = useState('')

  const counts = useMemo(() => {
    if (!data) return { pending: 0, approved: 0, revision: 0 }
    return data.reduce(
      (acc, s) => ({
        pending: acc.pending + (s.status === 'pending_evaluation' ? 1 : 0),
        approved: acc.approved + (s.status === 'approved' ? 1 : 0),
        revision: acc.revision + (s.status === 'needs_revision' ? 1 : 0),
      }),
      { pending: 0, approved: 0, revision: 0 },
    )
  }, [data])

  const filtered = useMemo(() => {
    if (!data) return []
    if (statusFilter === 'all') return data
    return data.filter((s) => s.status === statusFilter)
  }, [data, statusFilter])

  const isExpanded = (id) => {
    if (id in openIds) return openIds[id]
    return filtered.length === 1
  }

  const toggle = (id) => setOpenIds((prev) => ({ ...prev, [id]: !isExpanded(id) }))

  const fetchFile = (s, f) => {
    setDlError('')
    download(`/groups/${s.group_id}/project-submissions/${s.id}/files/${f.id}/download`, f.file_name).catch((err) =>
      setDlError(errorText(err)),
    )
  }

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
        <header className="hidden border-b border-slate-200 pb-6 md:block">
          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
            Final project submissions
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Every version your groups sent to a teacher, including files and evaluation feedback.
          </p>

          {data && (
            <dl className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <div className="flex items-baseline gap-1.5">
                <dt className="sr-only">Total submissions</dt>
                <dd className="font-display text-lg font-bold tabular-nums text-ink">{data.length}</dd>
                <span>submission{data.length === 1 ? '' : 's'}</span>
              </div>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <dt className="sr-only">Pending</dt>
                <dd className="font-display text-lg font-bold tabular-nums text-ink">{counts.pending}</dd>
                <span>pending</span>
              </div>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <div className="flex items-baseline gap-1.5">
                <dt className="sr-only">Approved</dt>
                <dd className="font-display text-lg font-bold tabular-nums text-ink">{counts.approved}</dd>
                <span>approved</span>
              </div>
              {counts.revision > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <div className="flex items-center gap-1.5 font-medium text-amber-800">
                    <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                    <span>{counts.revision} need{counts.revision === 1 ? 's' : ''} revision</span>
                  </div>
                </>
              )}
            </dl>
          )}
        </header>

        <PageState data={data} error={error} />
        {dlError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {dlError}
          </p>
        )}

        {/* Mobile card list matching StudentSubmissionsScreen */}
        {data && (
          <div className="space-y-3 md:hidden">
            {data.length > 0 && (
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5" role="group" aria-label="Filter by status">
                {FILTERS.map(([val, text]) => (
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
            )}

            {data.length === 0 ? (
              <div className="card p-4">
                <EmptyState title="No project submissions">
                  Final submissions from your groups will appear here.
                </EmptyState>
              </div>
            ) : filtered.length === 0 ? (
              <div className="card p-6 text-center text-sm text-slate-500">
                No submissions match this filter.
              </div>
            ) : (
              <ul className="space-y-3">
                {filtered.map((s) => {
                  const expanded = isExpanded(s.id)
                  return (
                    <li key={s.id} className="card p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="truncate font-display text-base font-extrabold text-ink">
                          {s.project_title} (v{s.version})
                        </h2>
                        <StatusBadge status={s.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{s.group_name} · {s.class_name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">Submitted {when(s.submitted_at)}</p>

                      {s.evaluation && (
                        <div className="mt-2.5 rounded-[10px] bg-teal-50 p-2.5">
                          <p className="text-sm font-extrabold text-teal-800">
                            Grade: {s.evaluation.grade}{s.evaluation.max_grade ? `/${s.evaluation.max_grade}` : ''}
                          </p>
                          <p className="mt-1 whitespace-pre-line text-xs text-slate-700">{s.evaluation.feedback}</p>
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggle(s.id)}
                          className="rounded-lg border border-teal-700/20 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800"
                        >
                          {expanded ? 'Hide files' : `Files (${s.files?.length || 0})`}
                        </button>
                        <Link
                          to={`/student/groups/${s.group_id}`}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                        >
                          Open group
                        </Link>
                      </div>

                      {expanded && (
                        <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                          {s.notes && <p className="whitespace-pre-line text-xs text-slate-600">{s.notes}</p>}
                          {s.files?.length ? (
                            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-slate-50/60">
                              {s.files.map((f) => (
                                <li key={f.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                                  <span className="truncate font-medium text-ink">{f.file_name} ({kb(f.file_size)})</span>
                                  <button
                                    type="button"
                                    onClick={() => fetchFile(s, f)}
                                    className="shrink-0 font-bold text-teal-700"
                                  >
                                    Download
                                  </button>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-slate-500">No files attached.</p>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}

        {/* Desktop list */}
        {data && (
          <section className="hidden card overflow-hidden md:block">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5 sm:px-6">
              <h2 className="font-display text-base font-bold text-ink">
                Submitted versions
                <span className="ml-2 font-sans text-sm font-medium tabular-nums text-slate-500">
                  {filtered.length}
                </span>
              </h2>

              {data.length > 0 && (
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by status">
                  {FILTERS.map(([val, text]) => (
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
                <EmptyState title="Nothing submitted yet">
                  When your group leader submits the final project, it will show up here with files and teacher feedback.
                </EmptyState>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No submissions match this filter.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filtered.map((s) => {
                  const expanded = isExpanded(s.id)
                  return (
                    <li key={s.id} className="px-5 py-5 sm:px-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3.5">
                          <UserAvatar name={s.group_name} size={42} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-display text-base font-bold text-ink">
                                {s.project_title}
                              </p>
                              <span className="text-xs font-semibold tabular-nums text-slate-500">
                                Version {s.version}
                              </span>
                            </div>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                              <span className="font-semibold text-teal-800">{s.group_name}</span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span>{s.class_name}</span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span>Submitted by {s.submitted_by_name}</span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="tabular-nums">{when(s.submitted_at)}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <StatusBadge status={s.status} />
                          <button
                            type="button"
                            onClick={() => toggle(s.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              expanded
                                ? 'bg-ink text-white hover:bg-slate-800'
                                : 'border border-teal-700/20 bg-teal-50 text-teal-800 hover:bg-teal-100'
                            }`}
                          >
                            {expanded ? 'Hide details' : 'View details'}
                          </button>
                          <Link
                            to={`/student/groups/${s.group_id}`}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Group
                          </Link>
                        </div>
                      </div>

                      {expanded && (
                        <div className="mt-4 grid grid-cols-1 gap-5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 lg:grid-cols-12">
                          {/* Description, notes, and downloadable files */}
                          <div className="space-y-4 lg:col-span-7">
                            {s.project_description && (
                              <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                  Project description
                                </p>
                                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                                  {s.project_description}
                                </p>
                              </div>
                            )}

                            {s.notes && (
                              <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                  Submission notes
                                </p>
                                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                                  {s.notes}
                                </p>
                              </div>
                            )}

                            <div>
                              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Attached files ({s.files?.length || 0})
                              </p>
                              {!s.files?.length ? (
                                <p className="text-xs text-slate-500">No files attached.</p>
                              ) : (
                                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-white">
                                  {s.files.map((f) => (
                                    <li key={f.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                                      <div className="min-w-0">
                                        <p className="truncate font-medium text-ink">{f.file_name}</p>
                                        <p className="text-xs tabular-nums text-slate-500">{kb(f.file_size)}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => fetchFile(s, f)}
                                        className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-teal-800 hover:border-teal-300 hover:bg-teal-50"
                                      >
                                        Download
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </div>

                          {/* Teacher evaluation box */}
                          <div className="lg:col-span-5">
                            <div className="h-full rounded-lg border border-slate-200/80 bg-white p-4">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Teacher evaluation
                              </p>
                              {s.evaluation ? (
                                <div className="mt-3 space-y-3">
                                  <div>
                                    <span className="text-xs text-slate-500">Grade</span>
                                    <p className="font-display text-2xl font-extrabold tabular-nums text-ink">
                                      {s.evaluation.grade}
                                    </p>
                                  </div>
                                  <div className="border-t border-slate-100 pt-3">
                                    <span className="text-xs text-slate-500">Feedback</span>
                                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                                      {s.evaluation.feedback}
                                    </p>
                                  </div>
                                  <p className="border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                                    {s.evaluation.evaluated_by_name} · {when(s.evaluation.evaluated_at)}
                                  </p>
                                </div>
                              ) : (
                                <p className="mt-3 text-sm text-slate-500">
                                  Waiting for your teacher to review and evaluate this version.
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
