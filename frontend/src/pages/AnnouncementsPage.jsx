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
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader title="Announcements" subtitle={teacher ? 'Everything you have posted.' : 'News from your teachers.'}>
          {teacher && <Link to="/teacher/classes" className="rounded bg-teal-700 px-4 py-2.5 font-semibold text-white hover:bg-teal-800">Post from a class</Link>}
        </PageHeader>
        <Panel title={teacher ? 'Posted by you' : 'From your teachers'}>
          <AnnouncementList params={{}} empty="Nothing posted yet." />
        </Panel>
      </div>
    </main>
  )
}
