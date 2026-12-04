import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import EmptyState from '../components/EmptyState'
import Hero from '../components/Hero'
import { BellIcon, BookIcon, ChartIcon, ClassIcon, InboxIcon, MegaphoneIcon, PlusIcon, TaskIcon, UsersIcon } from '../components/icons'
import PageState from '../components/PageState'
import Panel from '../components/Panel'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import AnnouncementList from './AnnouncementList'
import GroupProgressList from './GroupProgressList'
import { useFetch } from './useFetch'

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const solid = 'flex items-center gap-2 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition active:scale-[0.98] md:rounded-lg md:bg-teal-700 md:px-4 md:py-2.5 md:text-sm md:font-semibold md:hover:bg-teal-800'
const ghost = 'flex items-center gap-2 rounded-xl border border-teal-300/30 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 transition active:scale-[0.98] md:rounded-lg md:border-slate-300 md:bg-white md:px-4 md:py-2.5 md:text-sm md:font-semibold md:text-slate-700 md:shadow-xs md:hover:bg-slate-50'
const quickChip = 'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E6EDF2] bg-white px-3.5 py-2 text-xs font-bold text-ink shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-teal-200 hover:bg-teal-50/60'

export default function TeacherDashboard() {
  const { user } = useAuth()
  const { data, error } = useFetch('/teacher/dashboard')

  const waiting = data ? data.pending_enrollments + data.pending_evaluations : 0
  const subtitle = !data ? 'Loading your classes...' : data.classes_count === 0
    ? 'Create your first class to get a Class ID for your students.'
    : waiting === 0 ? 'Nothing is waiting for you.' : `${waiting} item${waiting === 1 ? '' : 's'} waiting for your review.`

  return (
    <main className="space-y-4 p-4 sm:space-y-6 sm:p-8">
      <Hero name={user.full_name} subtitle={subtitle} workspace="Teacher Workspace">
        <Link to="/teacher/classes" className={solid}><PlusIcon />New class</Link>
        <Link to="/teacher/submissions" className={ghost}>Review submissions</Link>
      </Hero>
      <PageState data={data} error={error} />
      {data && (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            <StatCard
              label="Classes"
              value={data.classes_count}
              to="/teacher/classes"
              icon={ClassIcon}
              color="sky"
              hint={`${data.classes_count} active`}
            />
            <StatCard
              label="Groups"
              value={data.groups_count}
              to="/teacher/groups"
              icon={UsersIcon}
              color="teal"
              hint={`${data.groups_count} active`}
            />
            <StatCard
              label="Enroll Req."
              value={data.pending_enrollments}
              to="/teacher/classes"
              icon={TaskIcon}
              color="amber"
              hint={data.pending_enrollments > 0 ? 'Action required' : 'Up to date'}
            />
            <StatCard
              label="To Grade"
              value={data.pending_evaluations}
              to="/teacher/submissions"
              icon={InboxIcon}
              color="violet"
              hint={data.pending_evaluations > 0 ? 'Awaiting review' : 'All evaluated'}
            />
          </div>

          {/* Mobile quick action chips matching TeacherDashboardScreen */}
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5 md:hidden">
            <Link to="/teacher/assignments" className={quickChip}>
              <span className="text-teal-600"><BookIcon /></span>
              Assignments
            </Link>
            <Link to="/teacher/announcements" className={quickChip}>
              <span className="text-teal-600"><MegaphoneIcon /></span>
              Announcements
            </Link>
            <Link to="/notifications" className={quickChip}>
              <span className="text-teal-600"><BellIcon /></span>
              Notifications
            </Link>
            <Link to="/teacher/reports" className={quickChip}>
              <span className="text-teal-600"><ChartIcon /></span>
              Reports
            </Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Recent project submissions" to="/teacher/submissions" icon={InboxIcon}>
              {data.recent_submissions.length === 0 ? (
                <EmptyState title="No submissions yet" icon={<InboxIcon />}>Final projects from your groups will appear here.</EmptyState>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {data.recent_submissions.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:bg-slate-50/50 px-2 rounded transition">
                      <Link to={`/teacher/submissions/${s.id}`} className="font-semibold text-teal-800 hover:underline">
                        {s.group_name} · v{s.version}
                        <span className="block text-xs font-normal text-slate-500 mt-0.5">{when(s.submitted_at)}</span>
                      </Link>
                      <StatusBadge status={s.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel title="Recent announcements" to="/teacher/announcements" icon={MegaphoneIcon}>
              <AnnouncementList params={{}} empty="Post one from any class page." />
            </Panel>
            <div className="lg:col-span-2">
              <Panel title="Group progress" to="/teacher/groups" linkText="All groups" icon={ChartIcon}>
                <GroupProgressList groups={data.group_progress} />
              </Panel>
            </div>
          </div>
        </>
      )}
    </main>
  )
}
