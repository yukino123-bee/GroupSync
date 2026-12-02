import { useEffect, useState } from 'react'
import api from '../api/client'
import EmptyState from '../components/EmptyState'
import { errorText } from './errorText'

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

export default function AnnouncementList({ params, reloadKey = 0, empty = 'No announcements yet.' }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const key = JSON.stringify(params)

  useEffect(() => {
    api.get('/announcements', { params: JSON.parse(key) }).then((r) => setItems(r.data), (err) => setError(errorText(err)))
  }, [key, reloadKey])

  if (error) return <p role="alert" className="text-sm text-red-600">{error}</p>
  if (!items) return <p className="text-sm text-slate-500">Loading...</p>
  if (items.length === 0) return <EmptyState title="No announcements">{empty}</EmptyState>
  return (
    <ul className="space-y-3">
      {items.map((a) => (
        <li key={a.id} className="rounded border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-display text-base font-bold text-ink">{a.title}</p>
            <span className="text-xs text-slate-500">{when(a.created_at)}</span>
          </div>
          <p className="mt-1 whitespace-pre-line text-slate-700">{a.message}</p>
          <p className="mt-1 text-xs font-medium text-teal-800">{a.teacher_name} → {a.group_name ? a.group_name : `everyone in ${a.class_name}`}</p>
        </li>
      ))}
    </ul>
  )
}
