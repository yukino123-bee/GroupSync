import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import EmptyState from '../components/EmptyState'
import Hero from '../components/Hero'
import { BellIcon, BookIcon, CalendarIcon, ClassIcon, MegaphoneIcon, PlusIcon, PulseIcon, TaskIcon, UsersIcon } from '../components/icons'
import PageState from '../components/PageState'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import AnnouncementList from './AnnouncementList'
import { useFetch } from './useFetch'

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const label = (a) => a.replace(/_/g, ' ')
const solid = 'flex items-center gap-2 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition active:scale-[0.98] md:rounded-lg md:bg-teal-700 md:px-4 md:py-2.5 md:text-sm md:font-semibold md:hover:bg-teal-800'
const ghost = 'flex items-center gap-2 rounded-xl border border-teal-300/30 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition active:scale-[0.98] md:rounded-lg md:border-slate-300 md:bg-white md:px-4 md:py-2.5 md:text-sm md:font-semibold md:text-slate-700 md:shadow-xs md:hover:bg-slate-50'
const quickChip = 'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E6EDF2] bg-white px-3.5 py-2 text-xs font-bold text-ink shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-teal-200 hover:bg-teal-50/60'

export default function StudentDashboard() {
  const { user } = useAuth()
  const { data, error } = useFetch('/student/dashboard')
  const [now] = useState(() => Date.now())

  const subtitle = !data ? 'Loading your workspace...' : data.groups_count === 0
    ? 'Let’s get you set up with your first project.'
    : data.pending_tasks === 0 ? 'You’re all caught up on your tasks.' : `You have ${data.pending_tasks} task${data.pending_tasks === 1 ? '' : 's'} to finish.`

  return (
    <main className="space-y-4 p-4 sm:space-y-6 sm:p-8">
      <Hero name={user.full_name} subtitle={subtitle} workspace="Student Workspace">
        <Link to="/student/groups?panel=create" className={solid}><PlusIcon />Create group</Link>
        <Link to="/student/groups?panel=join" className={ghost}>Join group</Link>
      </Hero>

      <PageState data={data} error={error} />

      {data && (
        <>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <StatCard
              label="Groups"
              value={data.groups_count}
              to="/student/groups"
              icon={UsersIcon}
              color="teal"
              hint={data.groups_count === 0 ? 'No active groups yet' : `${data.groups_count} active group${data.groups_count === 1 ? '' : 's'}`}
            />
            <StatCard
              label="Classes"
              value={data.classes_count}
              to="/student/classes"
              icon={ClassIcon}
              color="sky"
              hint={data.classes_count === 0 ? 'Not enrolled in any class' : `${data.classes_count} enrolled class${data.classes_count === 1 ? '' : 'es'}`}
            />
            <StatCard
              label="Pending"
              value={data.pending_tasks}
              to="/student/tasks"
              icon={TaskIcon}
              color="amber"
              hint={data.pending_tasks === 0 ? 'All tasks completed' : `${data.pending_tasks} pending task${data.pending_tasks === 1 ? '' : 's'}`}
            />
          </div>

          {/* Mobile quick action chips matching StudentDashboardScreen */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5 md:hidden">
            <Link to="/student/assignments" className={quickChip}>
              <span className="text-teal-600"><BookIcon /></span>
              Assignments
            </Link>
            <Link to="/student/announcements" className={quickChip}>
              <span className="text-teal-600"><MegaphoneIcon /></span>
              Announcements
            </Link>
            <Link to="/notifications" className={quickChip}>
              <span className="text-teal-600"><BellIcon /></span>
              Notifications
            </Link>
          </div>

          {data.groups_count === 0 && (
            <div className="relative overflow-hidden rounded-xl border border-teal-200/90 bg-gradient-to-br from-teal-50/70 via-white to-emerald-50/30 p-6 shadow-xs">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100/90 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                    Quick setup guide
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold text-ink">Get started with your academic project</h3>
                  <p className="mt-1 max-w-xl text-sm text-slate-600">
                    GroupSync manages your collaborative projects from group formation to final teacher evaluation.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Link to="/student/groups?panel=create" className={solid}>
                    <PlusIcon /> Create group
                  </Link>
                  <Link to="/student/groups?panel=join" className={ghost}>
                    Join with code
                  </Link>
                </div>
              </div>

              <div className="mt-5 grid gap-4 border-t border-teal-100/80 pt-5 sm:grid-cols-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white shadow-xs">1</span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-950">1. Form your group</p>
                    <p className="mt-0.5 text-xs text-slate-600">Create a group and share your join code with your teammates.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white shadow-xs">2</span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-950">2. Link to your class</p>
                    <p className="mt-0.5 text-xs text-slate-600">Your group leader inputs the Class ID provided by your teacher.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white shadow-xs">3</span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-950">3. Collaborate & submit</p>
                    <p className="mt-0.5 text-xs text-slate-600">Assign responsibilities, log updates, and submit deliverables.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel
              title="Upcoming deadlines"
              count={data.upcoming_deadlines.length}
              to="/student/tasks"
              linkText="My tasks"
              icon={CalendarIcon}
            >
              {data.upcoming_deadlines.length === 0 ? (
                <EmptyState
                  title="No deadlines coming up"
                  icon={<CalendarIcon />}
                >
                  Tasks with an active due date will show here.
                </EmptyState>
              ) : (
                <ul className="space-y-3 text-sm">
                  {data.upcoming_deadlines.map((d) => {
                    const late = new Date(d.deadline).getTime() < now
                    return (
                      <li key={d.task_id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 p-3 hover:bg-slate-50/80 transition">
                        <div>
                          <Link to={`/student/groups/${d.group_id}`} className="font-semibold text-teal-800 hover:underline">{d.title}</Link>
                          <p className="text-xs text-slate-500 mt-0.5">{d.group_name}</p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${late ? 'bg-red-50 text-red-700 ring-1 ring-red-600/10' : 'bg-teal-50 text-teal-800 ring-1 ring-teal-600/10'}`}>
                          {late ? 'Overdue · ' : ''}{when(d.deadline)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Panel>

            <Panel
              title="Recent announcements"
              to="/student/announcements"
              icon={MegaphoneIcon}
            >
              <AnnouncementList params={{}} empty="Your teachers’ posts will appear here." />
            </Panel>

            <div className="lg:col-span-2">
              <Panel title="Recent group activity" icon={PulseIcon}>
                {data.recent_activity.length === 0 ? (
                  <EmptyState
                    title="No group activity yet"
                    icon={<PulseIcon />}
                    action={
                      <Link to="/student/groups?panel=create" className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-teal-800 transition">
                        Create a group
                      </Link>
                    }
                  >
                    Task updates, submissions and reviews from your groups will show here.
                  </EmptyState>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {data.recent_activity.map((a, i) => (
                      <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-slate-50/50 px-2 rounded transition">
                        <span className="text-slate-700">
                          <span className="font-semibold capitalize text-ink">{label(a.action)}</span>{a.task_title && ` · ${a.task_title}`}
                          <span className="block text-xs text-slate-500 mt-0.5">{a.group_name} · {a.actor_name}</span>
                        </span>
                        <span className="text-xs text-slate-500 font-medium">{when(a.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>
        </>
      )}
    </main>
  )
}
