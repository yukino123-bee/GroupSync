import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import EmptyState from '../components/EmptyState'
import { BellIcon, ClassIcon, InboxIcon, MegaphoneIcon, TaskIcon, UsersIcon } from '../components/icons'
import PageHeader from '../components/PageHeader'
import { errorText } from './errorText'

const ICONS = {
  task_assigned: TaskIcon, work_submitted: InboxIcon, revision_requested: TaskIcon, work_approved: TaskIcon,
  announcement: MegaphoneIcon, join_request: UsersIcon, enrollment_request: ClassIcon, enrollment_decided: ClassIcon,
  project_submitted: InboxIcon, project_evaluated: InboxIcon, revision_requested_by_teacher: InboxIcon,
}
const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

export default function Notifications() {
  const navigate = useNavigate()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get('/notifications', { params: { limit: 100 } }).then((r) => setItems(r.data), (err) => setError(errorText(err)))
  }, [])

  useEffect(load, [load])

  const open = async (n) => {
    try {
      if (!n.read) await api.post(`/notifications/${n.id}/read`)
    } catch (err) {
      return setError(errorText(err))
    }
    if (n.link) navigate(n.link)
    else load()
  }

  const readAll = async () => {
    try {
      await api.post('/notifications/read-all')
      load()
    } catch (err) {
      setError(errorText(err))
    }
  }

  const unread = items?.filter((n) => !n.read).length || 0

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-3xl space-y-4 md:space-y-6">
        {/* Mobile Mark all as read button matching NotificationsScreen */}
        {unread > 0 && (
          <button
            type="button"
            onClick={readAll}
            className="flex min-h-[46px] w-full items-center justify-center rounded-[14px] border border-teal-600 bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-700 transition hover:bg-teal-100/70 md:hidden"
          >
            Mark all as read
          </button>
        )}

        {/* Desktop header */}
        <div className="hidden md:block">
          <PageHeader title="Notifications" subtitle={unread ? `${unread} unread` : 'You are all caught up.'}>
            {unread > 0 && <button onClick={readAll} className="rounded border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50">Mark all as read</button>}
          </PageHeader>
        </div>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {items === null && !error && <p className="text-slate-500">Loading...</p>}
        {items?.length === 0 && <EmptyState title="No notifications yet">Task assignments, reviews, announcements and grades will show up here.</EmptyState>}

        {/* Mobile card list matching NotificationsScreen */}
        <ul className="space-y-2.5 md:hidden">
          {items?.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => open(n)}
                className={`block w-full card p-4 text-left transition active:scale-[0.99] ${
                  n.read ? '' : '!border-teal-600 !bg-teal-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <span className="flex-1 text-sm font-semibold text-ink">{n.message}</span>
                  {!n.read && <span aria-label="unread" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-600" />}
                </div>
                <span className="mt-1.5 block text-xs text-slate-500">{when(n.created_at)}</span>
              </button>
            </li>
          ))}
        </ul>

        {/* Desktop list */}
        <ul className="hidden space-y-2 md:block">
          {items?.map((n) => {
            const Icon = ICONS[n.kind] || BellIcon
            return (
              <li key={n.id}>
                <button onClick={() => open(n)} className={`flex w-full items-start gap-4 rounded-md p-4 text-left ring-1 transition hover:shadow-md ${n.read ? 'bg-white text-slate-600 ring-slate-100' : 'bg-teal-50 text-ink ring-teal-100'}`}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded ${n.read ? 'bg-slate-100 text-slate-500' : 'bg-teal-700 text-white'}`}><Icon /></span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${n.read ? '' : 'font-semibold'}`}>{n.message}</span>
                    <span className="block text-xs text-slate-500">{when(n.created_at)}</span>
                  </span>
                  {!n.read && <span aria-label="unread" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-teal-700" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </main>
  )
}
