import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/client'
import ContributionsModal from '../components/ContributionsModal'
import Eyebrow from '../components/Eyebrow'
import StatusBadge from '../components/StatusBadge'
import UserAvatar from '../components/UserAvatar'
import { download } from './download'
import { errorText } from './errorText'

const kb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)
const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const field = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none'

export default function SubmissionReview() {
  const { id } = useParams()
  const [sub, setSub] = useState(null)
  const [history, setHistory] = useState([])
  const [form, setForm] = useState({ grade: '', feedback: '' })
  const [showRecords, setShowRecords] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api
      .get(`/project-submissions/${id}`)
      .then(async ({ data }) => {
        const h = (await api.get('/project-submissions', { params: { group_id: data.group_id } })).data
        setSub(data)
        setHistory(h.filter((v) => v.id !== data.id))
      })
      .catch((err) => setError(errorText(err)))
  }, [id])

  useEffect(load, [load])

  const decide = async (decision) => {
    if (busy) return
    setError('')
    if (form.grade === '' || !form.feedback.trim()) {
      return setError('Enter a grade and written feedback first')
    }
    setBusy(true)
    try {
      await api.post(`/project-submissions/${id}/evaluation`, {
        grade: Number(form.grade),
        feedback: form.feedback,
        decision,
      })
      load()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const fetchFile = (v, f) =>
    download(`/project-submissions/${v.id}/files/${f.id}/download`, f.file_name).catch((e) => setError(errorText(e)))

  if (error && !sub) return <p role="alert" className="p-8 text-red-600">{error}</p>
  if (!sub) return <p className="p-8 text-slate-500">Loading...</p>

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link
          to="/teacher/submissions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:underline"
        >
          <span aria-hidden="true">←</span>
          <span>Submissions</span>
        </Link>

        {/* Mobile summary card matching SubmissionReviewScreen */}
        <header className="card p-4 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <h1 className="truncate font-display text-base font-extrabold text-ink">
              {sub.project_title} (v{sub.version})
            </h1>
            <StatusBadge status={sub.status} />
          </div>
          <p className="mt-1 text-xs text-slate-500">{sub.group_name} · {sub.class_name}</p>
          <p className="mt-0.5 text-xs text-slate-500">By {sub.submitted_by_name} · {when(sub.submitted_at)}</p>
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowRecords(true)}
              className="rounded-xl border border-teal-600 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-700"
            >
              View contributions
            </button>
          </div>
        </header>

        {/* Desktop open editorial header */}
        <header className="hidden border-b border-slate-200 pb-6 md:block">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <Eyebrow>
                {sub.class_name} · Version {sub.version}
              </Eyebrow>
              <h1 className="mt-1.5 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                {sub.project_title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2.5 text-sm text-slate-600">
                <UserAvatar name={sub.group_name} size={26} />
                <span className="font-semibold text-ink">{sub.group_name}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span>Submitted by {sub.submitted_by_name}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="tabular-nums text-slate-500">{when(sub.submitted_at)}</span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <StatusBadge status={sub.status} />
              <button
                type="button"
                onClick={() => setShowRecords(true)}
                className="rounded-lg border border-teal-700/20 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                View contributions
              </button>
            </div>
          </div>
        </header>

        {/* Asymmetric 2-column review workspace */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left column: Submission details, deliverables, and version history */}
          <div className="space-y-6 lg:col-span-7">
            <section className="card overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                <h2 className="font-display text-base font-bold text-ink sm:text-lg">Submission overview</h2>
              </div>

              <div className="divide-y divide-slate-100">
                {(sub.project_description || sub.notes) && (
                  <div className="space-y-4 px-5 py-5 sm:px-6">
                    {sub.project_description && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Description</p>
                        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                          {sub.project_description}
                        </p>
                      </div>
                    )}
                    {sub.notes && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Group notes</p>
                        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                          {sub.notes}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="px-5 py-5 sm:px-6">
                  <div className="mb-3 flex items-baseline justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Attached files
                    </p>
                    <span className="text-xs tabular-nums text-slate-500">
                      {sub.files.length} file{sub.files.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  {sub.files.length === 0 ? (
                    <p className="text-sm text-slate-500">No files attached.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80">
                      {sub.files.map((f) => (
                        <li
                          key={f.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-slate-50/80"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{f.file_name}</p>
                            <p className="text-xs tabular-nums text-slate-500">{kb(f.file_size)}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => fetchFile(sub, f)}
                            className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:border-teal-300 hover:bg-teal-50"
                          >
                            Download
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            {history.length > 0 && (
              <section className="card overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="font-display text-base font-bold text-ink">
                    Other versions
                    <span className="ml-2 font-sans text-sm font-medium tabular-nums text-slate-500">
                      {history.length}
                    </span>
                  </h2>
                </div>
                <ul className="divide-y divide-slate-100">
                  {history.map((v) => (
                    <li
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm hover:bg-slate-50/60 sm:px-6"
                    >
                      <Link to={`/teacher/submissions/${v.id}`} className="font-medium text-teal-800 hover:underline">
                        Version {v.version}
                        {v.evaluation && (
                          <span className="ml-2 tabular-nums text-slate-600">· Grade {v.evaluation.grade}</span>
                        )}
                      </Link>
                      <StatusBadge status={v.status} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Right sticky column: Evaluation form or recorded evaluation */}
          <aside className="lg:sticky lg:top-6 lg:col-span-5">
            {sub.evaluation ? (
              <section className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="font-display text-base font-bold text-ink sm:text-lg">Evaluation</h2>
                  <StatusBadge status={sub.evaluation.status} />
                </div>
                <div className="space-y-4 p-5 sm:p-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Grade</p>
                    <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-ink">
                      {sub.evaluation.grade}
                    </p>
                  </div>
                  <div className="border-t border-slate-100 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Written feedback</p>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {sub.evaluation.feedback}
                    </p>
                  </div>
                  <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                    Evaluated by {sub.evaluation.evaluated_by_name} · {when(sub.evaluation.evaluated_at)}
                  </p>
                </div>
              </section>
            ) : (
              <section className="card overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="font-display text-base font-bold text-ink sm:text-lg">Evaluate this version</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Enter your grade and written feedback, then approve or request a revision.
                  </p>
                </div>

                <div className="space-y-4 p-5 sm:p-6">
                  <label className="block text-sm font-medium text-slate-700">
                    Grade
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      placeholder="Enter numeric grade"
                      value={form.grade}
                      onChange={(e) => setForm({ ...form, grade: e.target.value })}
                      className={field}
                    />
                  </label>

                  <label className="block text-sm font-medium text-slate-700">
                    Written feedback
                    <textarea
                      rows={5}
                      placeholder="Share strengths, issues found, or what needs to be revised..."
                      value={form.feedback}
                      onChange={(e) => setForm({ ...form, feedback: e.target.value })}
                      className={field}
                    />
                  </label>

                  {error && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                      {error}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => decide('approved')}
                      className="flex-1 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                    >
                      {busy ? 'Saving...' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => decide('needs_revision')}
                      className="flex-1 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      {busy ? 'Saving...' : 'Request revision'}
                    </button>
                  </div>
                </div>
              </section>
            )}
            {sub.evaluation && error && (
              <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            )}
          </aside>
        </div>
      </div>

      <ContributionsModal
        group={showRecords ? { name: sub.group_name, project_title: sub.project_title } : null}
        url={showRecords ? `/classes/${sub.class_id}/groups/${sub.group_id}/contributions` : null}
        onClose={() => setShowRecords(false)}
      />
    </main>
  )
}
