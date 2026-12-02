import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { download } from './download'
import { errorText } from './errorText'

const kb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)
const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const fileInput =
  'block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-100'

export default function TaskDetail({ task, leader, onChanged }) {
  const { user } = useAuth()
  const base = `/groups/${task.group_id}/tasks/${task.id}`
  const [files, setFiles] = useState([])
  const [subs, setSubs] = useState([])
  const [notes, setNotes] = useState('')
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    Promise.all([api.get(`${base}/attachments`), api.get(`${base}/submissions`)]).then(
      ([a, s]) => { setFiles(a.data); setSubs(s.data) },
      (err) => setError(errorText(err)),
    )
  }, [base])

  useEffect(load, [load])

  // keepText: a quick action (Start review) must not wipe feedback the leader is already typing
  const run = async (fn, { keepText = false } = {}) => {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await fn()
      if (!keepText) {
        setFeedback('')
        setNotes('')
      }
      load()
      onChanged()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const upload = (path) => (e) => {
    e.preventDefault()
    const form = new FormData(e.target)
    if (!form.get('file')?.name) return setError('Choose a file first')
    if (path === 'submissions') form.set('notes', notes)
    run(() => api.post(`${base}/${path}`, form)).then(() => e.target.reset())
  }

  const isAssignee = task.assignee_id === user.id
  const canSubmit = isAssignee && ['pending', 'revision_required'].includes(task.status)
  const canDecide = leader && ['submitted', 'under_review'].includes(task.status)

  return (
    <div className="mt-4 space-y-5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 text-sm">
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      {/* Reference files */}
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Reference files ({files.length})
          </p>
        </div>

        {files.length === 0 ? (
          <p className="text-xs text-slate-500">No reference files attached.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-white">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{f.file_name}</p>
                  <p className="text-xs tabular-nums text-slate-500">{kb(f.file_size)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => download(`${base}/attachments/${f.id}/download`, f.file_name).catch((e) => setError(errorText(e)))}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-teal-800 hover:border-teal-300 hover:bg-teal-50"
                >
                  Download
                </button>
              </li>
            ))}
          </ul>
        )}

        {leader && (
          <form onSubmit={upload('attachments')} className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <div className="min-w-0 flex-1">
              <input type="file" name="file" aria-label="Reference file" className={fileInput} disabled={busy} />
            </div>
            <button
              disabled={busy}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              {busy ? 'Uploading...' : 'Attach file'}
            </button>
          </form>
        )}
      </div>

      {/* Submissions */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Submissions ({subs.length})
        </p>

        {subs.length === 0 ? (
          <p className="text-xs text-slate-500">Nothing submitted yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {subs.map((s) => (
              <li key={s.id} className="rounded-lg border border-slate-200/80 bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-bold text-ink">Revision {s.revision_number}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">{s.submitted_by_name}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="tabular-nums text-slate-500">{when(s.submitted_at)}</span>
                  </div>

                  {s.decision && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        s.decision === 'approved'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {s.decision === 'approved' ? 'Approved' : 'Revision requested'}
                    </span>
                  )}
                </div>

                {/* Deliverable file row */}
                <div className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{s.file_name}</p>
                    <p className="text-xs tabular-nums text-slate-500">{kb(s.file_size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => download(`${base}/submissions/${s.id}/download`, s.file_name).catch((e) => setError(errorText(e)))}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-teal-800 hover:border-teal-300 hover:bg-teal-50"
                  >
                    Download
                  </button>
                </div>

                {s.notes && (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-700">Notes:</span> {s.notes}
                  </p>
                )}

                {s.decision && (
                  <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                    <span className={s.decision === 'approved' ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-800'}>
                      {s.decision === 'approved' ? 'Approved' : 'Revision requested'}
                    </span>{' '}
                    by <span className="font-medium text-ink">{s.reviewed_by_name}</span>
                    {s.feedback && <span className="text-slate-600"> — “{s.feedback}”</span>}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Assignee submission form */}
      {canSubmit && (
        <form onSubmit={upload('submissions')} className="space-y-3 rounded-lg border border-slate-200/80 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            {subs.length ? 'Submit a revision' : 'Submit your work'}
          </p>
          <input type="file" name="file" aria-label="Your work" className={fileInput} disabled={busy} />
          <textarea
            rows={2}
            placeholder="Add notes about what you completed (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            disabled={busy}
          />
          <div className="flex justify-end">
            <button
              disabled={busy}
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {busy ? 'Submitting...' : 'Submit work'}
            </button>
          </div>
        </form>
      )}

      {/* Leader review controls */}
      {canDecide && (
        <div className="space-y-3 rounded-lg border border-slate-200/80 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Leader review</p>
            {task.status === 'submitted' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => api.post(`${base}/review`, { action: 'start' }), { keepText: true })}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {busy ? 'Starting...' : 'Mark under review'}
              </button>
            )}
          </div>
          <textarea
            rows={2}
            placeholder="Feedback (required when requesting a revision)"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            disabled={busy}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => api.post(`${base}/review`, { action: 'request_revision', feedback }))}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
            >
              Request revision
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => api.post(`${base}/review`, { action: 'approve', feedback }))}
              className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              Approve
            </button>
          </div>
        </div>
      )}

      {leader && task.status === 'approved' && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3">
          <p className="text-xs font-medium text-emerald-900">
            This task is approved and ready to be marked final.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => api.post(`${base}/finalize`))}
            className="shrink-0 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {busy ? 'Finalizing...' : 'Finalize task'}
          </button>
        </div>
      )}
    </div>
  )
}
