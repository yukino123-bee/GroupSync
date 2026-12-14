import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api/client'
import EmptyState from '../components/EmptyState'
import { PlusIcon } from '../components/icons'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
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
      <div className="mx-auto max-w-5xl space-y-4 md:space-y-6">
        {/* Mobile actions row matching StudentGroupsScreen */}
        <div className="grid grid-cols-2 gap-2.5 md:hidden">
          <button
            type="button"
            onClick={() => setPanel('create')}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] bg-teal-600 px-3 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-teal-700"
          >
            + Create Group
          </button>
          <button
            type="button"
            onClick={() => setPanel('join')}
            className="flex min-h-[48px] items-center justify-center rounded-[14px] border border-teal-600 bg-teal-50 px-3 py-3 text-sm font-bold text-teal-700 transition hover:bg-teal-100/70"
          >
            Join by Code
          </button>
        </div>

        {/* Desktop header */}
        <div className="hidden md:block">
          <PageHeader title="My groups" subtitle="Every project group you lead or belong to.">
            <button onClick={() => setPanel('create')} className="flex items-center gap-2 rounded bg-teal-700 px-4 py-2.5 font-semibold text-white shadow hover:bg-teal-800"><PlusIcon />Create group</button>
            <button onClick={() => setPanel('join')} className="rounded border border-teal-700 px-4 py-2.5 font-semibold text-teal-800 hover:bg-teal-50">Join group</button>
          </PageHeader>
        </div>

        {panel === 'create' && (
          <GroupForm onSaved={(g) => navigate(`/student/groups/${g.id}`)} onCancel={() => setPanel(null)} />
        )}
        {panel === 'join' && <JoinGroup onDone={() => { setPanel(null); load() }} />}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {groups === null && !error && <p className="text-slate-500">Loading...</p>}
        {groups?.length === 0 && (
          <EmptyState title="No groups yet" action={<button onClick={() => setPanel('create')} className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 md:rounded md:bg-teal-700 md:font-semibold">Create your first group</button>}>
            Create a group, or join one with a Group ID from a classmate.
          </EmptyState>
        )}

        {/* Mobile card list matching StudentGroupsScreen */}
        <ul className="space-y-3 md:hidden">
          {groups?.map((g) => (
            <li key={g.id}>
              <Link to={`/student/groups/${g.id}`} className="block card p-4 transition active:scale-[0.99]">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="truncate font-display text-base font-extrabold text-ink">{g.name}</h2>
                  <StatusBadge status={g.my_role} />
                </div>
                <p className="mt-1 text-sm font-medium text-slate-700">{g.project_title}</p>
                <p className="mt-1.5 text-xs text-slate-500">
                  {g.group_code ? `Code: ${g.group_code} · ` : ''}{g.member_count} member{g.member_count === 1 ? '' : 's'}
                  {!g.class_id && <span className="font-semibold text-amber-700"> · Not enrolled</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop card grid */}
        <ul className="hidden gap-5 sm:grid-cols-2 md:grid lg:grid-cols-3">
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
