import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { errorText } from './errorText'

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

export default function AssignmentList({ params = {}, reloadKey = 0, canDelete = false, empty = 'No assignments posted yet.' }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [now] = useState(() => Date.now())
  const key = JSON.stringify(params)

  const load = useCallback(() => {
    api.get('/assignments', { params: JSON.parse(key) }).then(
      (r) => setItems(r.data),
      (err) => setError(errorText(err)),
    )
  }, [key])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  const remove = async (a) => {
    try {
      await api.delete(`/assignments/${a.id}`)
      setDeleting(null)
      load()
    } catch (err) {
      setDeleting(null)
      setError(errorText(err))
    }
  }

  if (error) return <p role="alert" className="text-sm text-red-600">{error}</p>
  if (!items) return <p className="text-sm text-slate-500">Loading...</p>
  if (items.length === 0) return <EmptyState title="No assignments">{empty}</EmptyState>

  return (
    <>
      <ul className="divide-y divide-slate-100">
        {items.map((a) => {
          const overdue = a.due_date && new Date(a.due_date).getTime() < now
          return (
            <li key={a.id} className="py-4 first:pt-0 last:pb-0 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-ink">{a.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-semibold text-teal-800">
                      {a.group_name ? a.group_name : `All groups in ${a.class_name}`}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span>By {a.teacher_name}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="tabular-nums">{when(a.created_at)}</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {a.due_date && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                        overdue ? 'bg-red-50 text-red-700' : 'bg-teal-50 text-teal-800'
                      }`}
                    >
                      {overdue ? 'Past due · ' : 'Due '}{when(a.due_date)}
                    </span>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeleting(a)}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {a.instructions}
              </p>
            </li>
          )
        })}
      </ul>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete assignment"
        message={deleting ? `Delete "${deleting.title}"? Students will no longer see it.` : ''}
        confirmLabel="Delete"
        danger
        onConfirm={() => deleting && remove(deleting)}
        onCancel={() => setDeleting(null)}
      />
    </>
  )
}
