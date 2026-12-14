import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../api/client'
import CodeChip from '../components/CodeChip'
import ConfirmDialog from '../components/ConfirmDialog'
import Eyebrow from '../components/Eyebrow'
import EmptyState from '../components/EmptyState'
import Panel from '../components/Panel'
import StatusBadge from '../components/StatusBadge'
import Tabs from '../components/Tabs'
import UserAvatar from '../components/UserAvatar'
import AnnouncementList from './AnnouncementList'
import AssignmentList from './AssignmentList'
import Contributions from './Contributions'
import EnrollClass from './EnrollClass'
import GroupForm from './GroupForm'
import ProjectSubmissions from './ProjectSubmissions'
import TaskList from './TaskList'
import { errorText } from './errorText'

export default function GroupPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [group, setGroup] = useState(null)
  const [requests, setRequests] = useState([])
  const [editing, setEditing] = useState(false)
  const [tab, setTab] = useState('tasks')
  const [confirmState, setConfirmState] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api
      .get(`/groups/${id}`)
      .then(async ({ data: g }) => {
        const reqs = g.my_role === 'leader' ? (await api.get(`/groups/${id}/requests`)).data : []
        setGroup(g)
        setRequests(reqs)
      })
      .catch((err) => setError(errorText(err)))
  }, [id])

  useEffect(load, [load])

  const act = async (fn, after = load) => {
    setError('')
    try {
      await fn()
      after()
    } catch (err) {
      setError(errorText(err))
    }
  }

  if (error && !group) return <p role="alert" className="p-8 text-red-600">{error}</p>
  if (!group) return <p className="p-8 text-slate-500">Loading...</p>
  const leader = group.my_role === 'leader'

  const tabs = [
    { id: 'tasks', label: leader ? 'Tasks' : 'My tasks' },
    { id: 'assignments', label: 'Assignments' },
    { id: 'project', label: 'Final project' },
    { id: 'members', label: 'Members', badge: requests.length },
    { id: 'announcements', label: 'Announcements' },
    { id: 'contributions', label: leader ? 'Contributions' : 'My record' },
    { id: 'class', label: 'Class' },
  ]

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link to="/student/groups" className="block text-sm font-medium text-teal-800 hover:underline">← My groups</Link>

        {editing ? (
          <GroupForm group={group} onSaved={() => { setEditing(false); load() }} onCancel={() => setEditing(false)} />
        ) : (
          <>
            {/* Mobile summary card matching GroupDetailScreen */}
            <header className="card p-4 md:hidden">
              <div className="flex items-center justify-between gap-2">
                <h1 className="truncate font-display text-[19px] font-extrabold text-ink">{group.name}</h1>
                <StatusBadge status={group.my_role} />
              </div>
              <p className="mt-1 text-[15px] font-semibold text-teal-700">{group.project_title}</p>
              {group.project_description && <p className="mt-1.5 text-[13px] text-slate-700">{group.project_description}</p>}
              <p className="mt-2 text-xs text-slate-500">
                {group.group_code ? `Group code: ${group.group_code} · ` : ''}
                {group.class_name
                  ? `Class: ${group.class_name}`
                  : group.pending_enrollment
                    ? `Pending: ${group.pending_enrollment}`
                    : 'Not enrolled in a class'}
              </p>
              {leader && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <CodeChip label="Group ID" code={group.group_code} />
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="rounded-xl border border-teal-600 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-700"
                  >
                    Edit group
                  </button>
                </div>
              )}
            </header>

            {/* Desktop editorial header */}
            <header className="hidden border-b border-slate-200 pb-6 md:block">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <Eyebrow>{[group.my_role, group.class_name, group.subject !== group.class_name && group.subject].filter(Boolean).join(' · ')}</Eyebrow>
                  <p className="mt-2 font-display text-4xl font-extrabold leading-none text-ink sm:text-5xl">{group.name}</p>
                  <p className="mt-3 text-lg font-medium text-slate-700">{group.project_title}</p>
                  {group.project_description && <p className="mt-1 text-slate-600">{group.project_description}</p>}
                </div>
                {leader && (
                  <button onClick={() => setEditing(true)} className="rounded border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Edit group</button>
                )}
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex -space-x-2 [&>span]:ring-2 [&>span]:ring-white">
                    {group.members.slice(0, 5).map((m) => <UserAvatar key={m.user_id} name={m.full_name} size={34} />)}
                  </span>
                  <span className="text-sm text-slate-600">{group.members.length} member{group.members.length === 1 ? '' : 's'}</span>
                </div>
                {leader && <CodeChip label="Group ID" code={group.group_code} />}
              </div>
            </header>
          </>
        )}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <Tabs tabs={tabs} value={tab} onChange={setTab} />

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-6">
          {tab === 'tasks' && <TaskList group={group} />}
          {tab === 'project' && <ProjectSubmissions group={group} />}

          {tab === 'members' && (
            <>
              {leader && requests.length > 0 && (
                <Panel title="Join requests">
                  <ul className="divide-y divide-slate-100">
                    {requests.map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <span className="flex items-center gap-3"><UserAvatar name={r.full_name} size={36} />{r.full_name}</span>
                        <span className="flex gap-2">
                          <button onClick={() => act(() => api.post(`/groups/${id}/requests/${r.id}/approve`))} className="rounded bg-teal-700 px-3 py-1.5 font-semibold text-white hover:bg-teal-800">Approve</button>
                          <button onClick={() => act(() => api.post(`/groups/${id}/requests/${r.id}/reject`))} className="rounded border border-slate-200 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-50">Reject</button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
              <Panel title={`Members (${group.members.length})`}>
                <ul className="divide-y divide-slate-100">
                  {group.members.map((m) => (
                    <li key={m.user_id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <span className="flex items-center gap-3">
                        <UserAvatar name={m.full_name} size={40} />
                        <span>
                          <span className="block font-medium text-ink">{m.full_name}</span>
                          <span className="text-xs text-slate-500">Joined {new Date(m.joined_at).toLocaleDateString([], { dateStyle: 'medium' })}</span>
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className={`rounded-sm px-2.5 py-1 text-xs font-semibold capitalize ${m.role === 'leader' ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600'}`}>{m.role}</span>
                        {leader && m.role !== 'leader' && (
                          <button
                            onClick={() => setConfirmState({
                              title: 'Remove member',
                              message: `Remove ${m.full_name} from ${group.name}?`,
                              confirmLabel: 'Remove',
                              run: () => act(() => api.delete(`/groups/${id}/members/${m.user_id}`)),
                            })}
                            className="text-red-700 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
              {!leader && (
                <button
                  onClick={() => setConfirmState({
                    title: 'Leave group',
                    message: `Leave "${group.name}"? You will need a new join request to come back.`,
                    confirmLabel: 'Leave group',
                    run: () => act(() => api.post(`/groups/${id}/leave`), () => navigate('/student/groups')),
                  })}
                  className="rounded border border-red-200 bg-white px-4 py-2.5 font-medium text-red-700 hover:bg-red-50"
                >
                  Leave group
                </button>
              )}
            </>
          )}

          {tab === 'assignments' && (
            <Panel title="Assignments">
              <AssignmentList params={{ group_id: id }} empty="No assignments from your teacher yet." />
            </Panel>
          )}

          {tab === 'announcements' && (
            <Panel title="Announcements">
              <AnnouncementList params={{ group_id: id }} empty="No announcements from your teacher yet." />
            </Panel>
          )}

          {tab === 'contributions' && (
            <Panel title={leader ? 'Contribution records' : 'My contribution record'}>
              <Contributions url={`/groups/${id}/contributions`} />
            </Panel>
          )}

          {tab === 'class' && (
            <Panel title="Class">
              {group.class_name ? (
                <p className="text-slate-700">Enrolled in <span className="font-semibold text-ink">{group.class_name}</span>.</p>
              ) : group.pending_enrollment ? (
                <EmptyState title="Waiting for approval">The teacher of {group.pending_enrollment} has your request.</EmptyState>
              ) : leader ? (
                <EnrollClass groupId={id} onSent={load} />
              ) : (
                <EmptyState title="Not enrolled yet">The group leader can enroll the group with a Class ID from your teacher.</EmptyState>
              )}
            </Panel>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        danger
        onConfirm={async () => {
          if (!confirmState) return
          const run = confirmState.run
          setConfirmState(null)
          await run()
        }}
        onCancel={() => setConfirmState(null)}
      />
    </main>
  )
}
