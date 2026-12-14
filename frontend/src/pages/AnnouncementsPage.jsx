import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import PageHeader from '../components/PageHeader'
import Panel from '../components/Panel'
import AnnouncementList from './AnnouncementList'

export default function AnnouncementsPage() {
  const { user } = useAuth()
  const teacher = user.role === 'teacher'
  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-4xl space-y-4 md:space-y-6">
        {teacher && (
          <Link
            to="/teacher/classes"
            className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700 md:hidden"
          >
            + Post Announcement from a Class
          </Link>
        )}
        <div className="hidden md:block">
          <PageHeader title="Announcements" subtitle={teacher ? 'Everything you have posted.' : 'News from your teachers.'}>
            {teacher && <Link to="/teacher/classes" className="rounded bg-teal-700 px-4 py-2.5 font-semibold text-white hover:bg-teal-800">Post from a class</Link>}
          </PageHeader>
        </div>
        <Panel title={teacher ? 'Posted by you' : 'From your teachers'}>
          <AnnouncementList params={{}} empty="Nothing posted yet." />
        </Panel>
      </div>
    </main>
  )
}
