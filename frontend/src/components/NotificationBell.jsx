import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { BellIcon } from './icons'

const POLL_MS = 30000

export default function NotificationBell({ compact = false }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const load = () => api.get('/notifications/unread-count').then((r) => setCount(r.data.count), () => {})
    load()
    const timer = setInterval(load, POLL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <Link
      to="/notifications"
      aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
      className={
        compact
          ? 'relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6EDF2] bg-slate-50 text-slate-700 transition hover:bg-teal-50 hover:text-teal-700'
          : 'relative flex h-11 w-11 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-teal-50 hover:text-teal-700'
      }
    >
      <BellIcon />
      {count > 0 && (
        <span
          className={
            compact
              ? 'absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white'
              : 'absolute -right-1 -top-1 min-w-5 rounded-sm bg-red-600 px-1.5 text-center text-xs font-semibold leading-5 text-white'
          }
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
