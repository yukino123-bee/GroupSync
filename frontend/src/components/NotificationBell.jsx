import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { BellIcon } from './icons'

const POLL_MS = 30000

export default function NotificationBell() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const load = () => api.get('/notifications/unread-count').then((r) => setCount(r.data.count), () => {})
    load()
    const timer = setInterval(load, POLL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <Link to="/notifications" aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
      className="relative flex h-11 w-11 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-teal-50 hover:text-teal-700">
      <BellIcon />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 min-w-5 rounded-sm bg-red-600 px-1.5 text-center text-xs font-semibold leading-5 text-white">{count}</span>
      )}
    </Link>
  )
}
