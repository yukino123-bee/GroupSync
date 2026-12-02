import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { BoardIcon, BookIcon, ChartIcon, ClassIcon, HomeIcon, InboxIcon, LogoutIcon, MegaphoneIcon, TaskIcon, UsersIcon } from './icons'
import Logo from './Logo'
import NotificationBell from './NotificationBell'
import ProfileModal from './ProfileModal'
import UserAvatar from './UserAvatar'

const NAV = {
  student: [
    { label: 'Dashboard', to: '/student', end: true, icon: HomeIcon },
    { label: 'My Classes', to: '/student/classes', icon: ClassIcon },
    { label: 'My Groups', to: '/student/groups', icon: UsersIcon },
    { label: 'My Tasks', to: '/student/tasks', icon: TaskIcon },
    { label: 'Assignments', to: '/student/assignments', icon: BookIcon },
    { label: 'Submissions', to: '/student/submissions', icon: InboxIcon },
    { label: 'Announcements', to: '/student/announcements', icon: MegaphoneIcon },
  ],
  teacher: [
    { label: 'Dashboard', to: '/teacher', end: true, icon: HomeIcon },
    { label: 'My Classes', to: '/teacher/classes', icon: ClassIcon },
    { label: 'Manage Groups', to: '/teacher/groups', icon: UsersIcon },
    { label: 'Assignments', to: '/teacher/assignments', icon: BookIcon },
    { label: 'Submissions', to: '/teacher/submissions', icon: BoardIcon },
    { label: 'Announcements', to: '/teacher/announcements', icon: MegaphoneIcon },
    { label: 'Reports', to: '/teacher/reports', icon: ChartIcon },
  ],
}

export default function AppShell() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [profile, setProfile] = useState(false)
  const content = useRef(null)

  // Page title follows the page's h1 (screen readers announce it on navigation)
  useEffect(() => {
    const node = content.current
    const sync = () => { document.title = `${node.querySelector('h1')?.textContent || 'Welcome'} · GroupSync` }
    sync()
    const watcher = new MutationObserver(sync)
    watcher.observe(node, { childList: true, subtree: true, characterData: true })
    return () => watcher.disconnect()
  }, [])

  const link = ({ isActive }) =>
    `flex items-center gap-3 rounded px-3 py-2 text-sm transition ${isActive ? 'bg-teal-50 font-semibold text-teal-800' : 'text-slate-600 hover:bg-slate-50 hover:text-ink'}`

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <a href="#main" className="sr-only z-50 rounded bg-white px-4 py-2 font-semibold text-teal-800 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        className={`${open ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-40 flex w-72 max-w-[82vw] flex-col border-r border-slate-100 bg-white p-4 shadow-xl transition-transform duration-200 ease-out md:sticky md:top-0 md:z-auto md:h-screen md:w-64 md:shrink-0 md:translate-x-0 md:shadow-none`}
      >
        <div className="mb-6 flex items-center justify-between px-2 md:mb-8">
          <Logo size={38} className="inline-flex" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 md:hidden"
          >
            Close
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto">
          {NAV[user.role].map(({ label, to, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={link} onClick={() => setOpen(false)}>
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 border-t border-slate-200 pt-4">
          <button onClick={() => { setOpen(false); setProfile(true) }} aria-label="View your profile" className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-slate-50">
            <UserAvatar name={user.full_name} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{user.full_name}</span>
              <span className="block text-xs capitalize text-slate-600">{user.role}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-sm font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100/80 hover:text-red-800"
          >
            <LogoutIcon />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-t-[3px] border-b-slate-100 border-t-teal-600 bg-white/90 px-4 py-3 shadow-sm backdrop-blur sm:px-8">
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Toggle menu"
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-semibold text-teal-800 hover:bg-teal-50 md:hidden"
          >
            Menu
          </button>
          <Logo size={36} className="md:hidden" />
          <span className="ml-auto flex items-center gap-4"><NotificationBell /></span>
        </header>
        <div id="main" ref={content} tabIndex={-1} className="outline-none"><Outlet /></div>
      </div>
      <ProfileModal open={profile} onClose={() => setProfile(false)} />
    </div>
  )
}
