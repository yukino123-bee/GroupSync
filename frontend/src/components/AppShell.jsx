import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { BoardIcon, BookIcon, ChartIcon, ClassIcon, HomeIcon, InboxIcon, LogoutIcon, MegaphoneIcon, TaskIcon, UserIcon, UsersIcon } from './icons'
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

const MOBILE_TABS = {
  student: [
    { label: 'Home', to: '/student', end: true, icon: HomeIcon },
    { label: 'Groups', to: '/student/groups', icon: UsersIcon },
    { label: 'Tasks', to: '/student/tasks', icon: TaskIcon },
    { label: 'Classes', to: '/student/classes', icon: ClassIcon },
    { label: 'Submissions', to: '/student/submissions', icon: InboxIcon },
  ],
  teacher: [
    { label: 'Home', to: '/teacher', end: true, icon: HomeIcon },
    { label: 'Classes', to: '/teacher/classes', icon: ClassIcon },
    { label: 'Groups', to: '/teacher/groups', icon: UsersIcon },
    { label: 'Submissions', to: '/teacher/submissions', icon: InboxIcon },
  ],
}

function mobileHeaderTitle(pathname) {
  if (pathname === '/student' || pathname === '/teacher') return 'Dashboard'
  if (pathname.startsWith('/student/groups/')) return 'Group'
  if (pathname.startsWith('/student/groups')) return 'Groups'
  if (pathname.startsWith('/student/tasks')) return 'My Tasks'
  if (pathname.startsWith('/student/classes')) return 'Classes'
  if (pathname.startsWith('/student/submissions')) return 'Submissions'
  if (pathname.startsWith('/teacher/classes/')) return 'Class'
  if (pathname.startsWith('/teacher/classes')) return 'Classes'
  if (pathname.startsWith('/teacher/groups')) return 'Groups'
  if (pathname.startsWith('/teacher/submissions/')) return 'Review Submission'
  if (pathname.startsWith('/teacher/submissions')) return 'Submissions'
  if (pathname.startsWith('/teacher/reports')) return 'Reports'
  if (pathname.endsWith('/assignments')) return 'Assignments'
  if (pathname.endsWith('/announcements')) return 'Announcements'
  if (pathname.startsWith('/notifications')) return 'Notifications'
  return 'GroupSync'
}

export default function AppShell() {
  const { user, logout } = useAuth()
  const location = useLocation()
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

  const headerIconBtn = ({ isActive }) =>
    `flex h-9 w-9 items-center justify-center rounded-xl border transition ${
      isActive
        ? 'border-teal-200 bg-teal-50 text-teal-700'
        : 'border-[#E6EDF2] bg-slate-50 text-slate-700 hover:bg-teal-50 hover:text-teal-700'
    }`

  const rolePrefix = `/${user.role}`
  const headerTitle = mobileHeaderTitle(location.pathname)

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <a href="#main" className="sr-only z-50 rounded bg-white px-4 py-2 font-semibold text-teal-800 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>

      {/* Desktop sidebar */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-100 md:bg-white md:p-4">
        <div className="mb-8 flex items-center justify-between px-2">
          <Logo size={38} className="inline-flex" />
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto">
          {NAV[user.role].map(({ label, to, end, icon: Icon }) => (
            <NavLink key={to} to={to} end={end} className={link}>
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 border-t border-slate-200 pt-4">
          <button onClick={() => setProfile(true)} aria-label="View your profile" className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-slate-50">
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
        {/* Top bar: mobile matches native app header; desktop keeps compact top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#E6EDF2] bg-white/95 px-4 py-3 backdrop-blur md:border-t-[3px] md:border-b-slate-100 md:border-t-teal-600 md:px-8 md:shadow-sm">
          <span className="truncate font-display text-xl font-extrabold tracking-tight text-ink md:hidden">
            {headerTitle}
          </span>

          {/* Mobile header quick actions matching mobile app AppNavigator */}
          <div className="flex items-center gap-2 md:hidden">
            <NavLink to={`${rolePrefix}/assignments`} aria-label="Assignments" className={headerIconBtn}>
              <BookIcon />
            </NavLink>
            <NavLink to={`${rolePrefix}/announcements`} aria-label="Announcements" className={headerIconBtn}>
              <MegaphoneIcon />
            </NavLink>
            <NotificationBell compact />
            <button
              type="button"
              onClick={() => setProfile(true)}
              aria-label="Profile and settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 text-teal-600 transition hover:bg-teal-100"
            >
              <UserIcon />
            </button>
          </div>

          {/* Desktop header right */}
          <span className="ml-auto hidden items-center gap-4 md:flex">
            <NotificationBell />
          </span>
        </header>

        <div id="main" ref={content} tabIndex={-1} className="pb-24 outline-none md:pb-0">
          <Outlet />
        </div>
      </div>

      {/* Mobile bottom tab bar matching mobile app AppNavigator */}
      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6EDF2] bg-white/95 shadow-[0_-2px_10px_rgba(15,23,42,0.05)] backdrop-blur md:hidden"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 8px)' }}
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1.5">
          {MOBILE_TABS[user.role].map(({ label, to, end, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-bold transition ${
                  isActive ? 'text-teal-600' : 'text-[#64748B] hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`flex h-6 w-6 items-center justify-center ${isActive ? 'scale-105' : ''} transition-transform`}>
                    <Icon />
                  </span>
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <ProfileModal open={profile} onClose={() => setProfile(false)} />
    </div>
  )
}
