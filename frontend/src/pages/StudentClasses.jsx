import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import PageState from '../components/PageState'
import UserAvatar from '../components/UserAvatar'
import EnrollClass from './EnrollClass'
import { errorText } from './errorText'
import { useFetch } from './useFetch'

export default function StudentClasses() {
  const [refreshKey, setRefreshKey] = useState(0)
  const [joinOpen, setJoinOpen] = useState(false)
  const [groups, setGroups] = useState(null)
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [joinError, setJoinError] = useState('')
  const { data, error } = useFetch('/student/classes', { refreshKey })

  const openJoin = async () => {
    setJoinOpen(true)
    setSelectedGroup(null)
    setJoinError('')
    try {
      setGroups((await api.get('/groups')).data)
    } catch (err) {
      setJoinError(errorText(err))
    }
  }

  const closeJoin = () => {
    setJoinOpen(false)
    setSelectedGroup(null)
    setJoinError('')
  }

  const availableGroups = groups?.filter((group) => group.my_role === 'leader' && !group.class_id && !group.pending_enrollment) || []

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-4 md:space-y-6">
        <div className="flex justify-end md:hidden">
          <button type="button" onClick={openJoin} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-800">
            Join class
          </button>
        </div>
        <div className="hidden md:block">
          <PageHeader title="My classes" subtitle="Classes your groups are enrolled in.">
            <button type="button" onClick={openJoin} className="rounded bg-teal-700 px-4 py-2.5 font-semibold text-white shadow hover:bg-teal-800">
              Join class
            </button>
          </PageHeader>
        </div>
        {joinOpen && (
          <section className="card p-5 sm:p-6" aria-labelledby="join-class-title">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="join-class-title" className="text-lg font-bold text-ink">Join a class</h2>
                <p className="mt-1 text-sm text-slate-600">Choose a group and enter the Class ID from your teacher.</p>
              </div>
              <button type="button" onClick={closeJoin} className="text-sm font-semibold text-slate-500 hover:text-slate-800">Close</button>
            </div>
            {joinError && <p role="alert" className="mt-4 text-sm text-red-600">{joinError}</p>}
            {groups === null && !joinError && <p className="mt-5 text-sm text-slate-500">Loading your groups...</p>}
            {groups && availableGroups.length === 0 && (
              <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                <p>You need to lead an unenrolled group before joining a class.</p>
                <Link to="/student/groups" onClick={closeJoin} className="mt-2 inline-block font-semibold text-teal-700 hover:underline">Go to My groups</Link>
              </div>
            )}
            {groups && availableGroups.length > 0 && !selectedGroup && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {availableGroups.map((group) => (
                  <button key={group.id} type="button" onClick={() => setSelectedGroup(group)} className="rounded-lg border border-slate-200 p-4 text-left transition hover:border-teal-600 hover:bg-teal-50">
                    <span className="block font-semibold text-ink">{group.name}</span>
                    <span className="mt-1 block text-xs text-slate-500">{group.member_count} member{group.member_count === 1 ? '' : 's'} · Group leader</span>
                  </button>
                ))}
              </div>
            )}
            {selectedGroup && (
              <div className="mt-5">
                <button type="button" onClick={() => setSelectedGroup(null)} className="mb-3 text-sm font-semibold text-teal-700 hover:underline">← Choose another group</button>
                <EnrollClass
                  groupId={selectedGroup.id}
                  onSent={() => {
                    setRefreshKey((key) => key + 1)
                    closeJoin()
                  }}
                />
              </div>
            )}
          </section>
        )}
        <PageState data={data} error={error} />
        {data?.length === 0 && (
          <EmptyState title="No classes yet">Your groups aren't enrolled in a class. The group leader can enroll a group with a Class ID from your teacher.</EmptyState>
        )}

        {/* Mobile card list matching StudentClassesScreen */}
        <ul className="space-y-2.5 md:hidden">
          {data?.map((c) => (
            <li key={`${c.class_id}-${c.group_id}`} className="card p-4">
              <h2 className="font-display text-base font-extrabold text-ink">{c.name}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {c.academic_year} · {c.year_level}{c.section ? ` (${c.section})` : ''}
              </p>
              <p className="mt-1 text-xs text-slate-500">Teacher: {c.teacher_name}</p>
              <Link
                to={`/student/groups/${c.group_id}`}
                className="mt-2 inline-block text-xs font-bold text-teal-700 hover:underline"
              >
                Enrolled via: {c.group_name}
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop card grid */}
        <ul className="hidden gap-5 sm:grid-cols-2 md:grid">
          {data?.map((c) => (
            <li key={`${c.class_id}-${c.group_id}`} className="overflow-hidden card">
              <div className="bg-sheet/60 px-5 py-4">
                <h2 className="text-lg font-bold text-ink">{c.name}</h2>
                <p className="text-sm text-slate-600">{c.academic_year} · {c.year_level}{c.section && ` · Section ${c.section}`}</p>
              </div>
              <div className="flex items-center justify-between gap-3 p-5 text-sm">
                <span className="flex items-center gap-3"><UserAvatar name={c.teacher_name} size={36} /><span><span className="block text-xs text-slate-500">Teacher</span>{c.teacher_name}</span></span>
                <Link to={`/student/groups/${c.group_id}`} className="rounded bg-teal-700 px-3.5 py-2 font-semibold text-white hover:bg-teal-800">{c.group_name}</Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
