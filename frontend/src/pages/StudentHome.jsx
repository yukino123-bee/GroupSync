import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import EmptyState from '../components/EmptyState'
import { PlusIcon } from '../components/icons'
import PageHeader from '../components/PageHeader'
import GroupForm from './GroupForm'
import JoinGroup from './JoinGroup'
import { errorText } from './errorText'

export default function StudentHome() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [groups, setGroups] = useState(null)
  const [panel, setPanel] = useState(['create', 'join'].includes(params.get('panel')) ? params.get('panel') : null) // 'create' | 'join' | null
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get('/groups').then((r) => setGroups(r.data), (err) => setError(errorText(err)))
  }, [])

  useEffect(load, [load])

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader title="My groups" subtitle="Every project group you lead or belong to.">
          <button onClick={() => setPanel('create')} className="flex items-center gap-2 rounded bg-teal-700 px-4 py-2.5 font-semibold text-white shadow hover:bg-teal-800"><PlusIcon />Create group</button>
          <button onClick={() => setPanel('join')} className="rounded border border-teal-700 px-4 py-2.5 font-semibold text-teal-800 hover:bg-teal-50">Join group</button>
        </PageHeader>

        {panel === 'create' && (
          <GroupForm onSaved={(g) => navigate(`/student/groups/${g.id}`)} onCancel={() => setPanel(null)} />
        )}
        {panel === 'join' && <JoinGroup onDone={() => { setPanel(null); load() }} />}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {groups === null && !error && <p className="text-slate-500">Loading...</p>}
        {groups?.length === 0 && (
          <EmptyState title="No groups yet" action={<button onClick={() => setPanel('create')} className="rounded bg-teal-700 px-4 py-2.5 font-semibold text-white hover:bg-teal-800">Create your first group</button>}>
            Create a group, or join one with a Group ID from a classmate.
          </EmptyState>
        )}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups?.map((g) => (
            <li key={g.id}>
              <Link to={`/student/groups/${g.id}`} className="group flex h-full flex-col card p-5 transition hover:border-teal-700 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-display text-5xl font-extrabold leading-none text-teal-700/20 group-hover:text-teal-700/40">{g.name[0].toUpperCase()}</span>
                  <span className={`rounded-sm px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${g.my_role === 'leader' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'}`}>{g.my_role}</span>
                </div>
                <h2 className="mt-3 text-xl font-extrabold text-ink">{g.name}</h2>
                <p className="text-sm text-slate-600">{g.project_title}</p>
                <p className="mt-auto pt-4 text-xs text-slate-500">
                  {g.member_count} member{g.member_count === 1 ? '' : 's'} · {g.class_id ? 'enrolled in a class' : <span className="font-semibold text-amber-700">not enrolled yet</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
