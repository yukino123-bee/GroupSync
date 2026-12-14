import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import UserAvatar from '../components/UserAvatar'
import { errorText } from './errorText'

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

export default function TeacherSubmissions() {
  const [pendingOnly, setPendingOnly] = useState(true)
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/project-submissions', { params: pendingOnly ? { status: 'pending_evaluation' } : {} })
      .then((r) => setItems(r.data), (err) => setError(errorText(err)))
  }, [pendingOnly])

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-4 md:space-y-6">
        {/* Mobile filter toggle matching TeacherSubmissionsScreen */}
        <div className="flex items-center justify-between md:hidden">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input type="checkbox" checked={pendingOnly} onChange={(e) => { setItems(null); setPendingOnly(e.target.checked) }} className="accent-teal-600" />
            Only waiting for evaluation
          </label>
        </div>

        {/* Desktop header */}
        <div className="hidden md:block">
          <PageHeader title="Project submissions" subtitle="Review, grade and send feedback.">
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={pendingOnly} onChange={(e) => { setItems(null); setPendingOnly(e.target.checked) }} className="accent-teal-700" />
              Only waiting for evaluation
            </label>
          </PageHeader>
        </div>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {items === null && !error && <p className="text-slate-500">Loading...</p>}
        {items?.length === 0 && (
          <EmptyState title={pendingOnly ? 'All caught up' : 'No submissions yet'}>
            {pendingOnly ? 'Nothing is waiting for evaluation.' : 'Final projects from your groups will appear here.'}
          </EmptyState>
        )}

        {/* Mobile card list matching TeacherSubmissionsScreen */}
        <ul className="space-y-2.5 md:hidden">
          {items?.map((p) => (
            <li key={p.id}>
              <Link to={`/teacher/submissions/${p.id}`} className="block card p-4 transition active:scale-[0.99]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-base font-extrabold text-ink">
                    {p.project_title} (v{p.version})
                  </span>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{p.group_name} · {p.class_name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Submitted {when(p.submitted_at)}
                  {p.evaluation && <span className="ml-2 font-bold text-teal-700">· Grade {p.evaluation.grade}/{p.evaluation.max_grade}</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop list */}
        <ul className="hidden space-y-3 md:block">
          {items?.map((p) => (
            <li key={p.id}>
              <Link to={`/teacher/submissions/${p.id}`} className="flex flex-wrap items-center justify-between gap-3 card p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                <span className="flex items-center gap-4">
                  <UserAvatar name={p.group_name} size={48} />
                  <span>
                    <span className="block text-base font-bold text-ink">{p.group_name} · Version {p.version}</span>
                    <span className="block text-sm text-slate-600">{p.project_title}</span>
                    <span className="block text-xs text-slate-500">{p.class_name} · {p.submitted_by_name} · {when(p.submitted_at)}</span>
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  {p.evaluation && <span className="rounded bg-teal-700 px-2.5 py-1 text-sm font-bold text-white">{p.evaluation.grade}/{p.evaluation.max_grade}</span>}
                  <StatusBadge status={p.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
