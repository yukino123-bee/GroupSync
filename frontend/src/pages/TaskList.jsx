import { useCallback, useEffect, useState } from 'react'
import api from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { PlusIcon } from '../components/icons'
import StatusBadge from '../components/StatusBadge'
import UserAvatar from '../components/UserAvatar'
import Panel from '../components/Panel'
import TaskDetail from './TaskDetail'
import TaskForm from './TaskForm'
import { errorText } from './errorText'


// Leader sees and manages every task; a member gets the same list filtered to their own by the API
export default function TaskList({ group }) {
  const leader = group.my_role === 'leader'
  const [tasks, setTasks] = useState(null)
  const [editing, setEditing] = useState(null) // null | {} (new) | task
  const [open, setOpen] = useState(null) // id of the expanded task
  const [deleting, setDeleting] = useState(null)
  const [now] = useState(() => Date.now())
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get(`/groups/${group.id}/tasks`).then((r) => setTasks(r.data), (err) => setError(errorText(err)))
  }, [group.id])

  useEffect(load, [load])

  const remove = async (t) => {
    try {
      await api.delete(`/groups/${group.id}/tasks/${t.id}`)
      setDeleting(null)
      load()
    } catch (err) {
      setDeleting(null)
      setError(errorText(err))
    }
  }

  return (
    <Panel
      title={leader ? 'Tasks' : 'My tasks'}
     
      action={leader && !editing && (
        <button onClick={() => setEditing({})} className="flex items-center gap-1.5 rounded bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-800"><PlusIcon />New task</button>
      )}
    >
      {editing && (
        <TaskForm
          groupId={group.id}
          members={group.members}
          task={editing.id ? editing : null}
          onSaved={() => { setEditing(null); load() }}
          onCancel={() => setEditing(null)}
        />
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {tasks?.length === 0 && (
        <EmptyState title={leader ? 'No tasks yet' : 'Nothing assigned to you'}>
          {leader ? 'Create a task and assign it to a member to get the group moving.' : 'When the leader assigns you a task, it will show up here.'}
        </EmptyState>
      )}
      <ul className="mt-3 space-y-3">
        {tasks?.map((t) => {
          const late = t.deadline && new Date(t.deadline).getTime() < now && !['approved', 'finalized'].includes(t.status)
          return (
            <li key={t.id} className={`overflow-hidden rounded border border-slate-200 bg-white p-4 text-sm`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-base font-semibold text-ink">{t.title}</span>
                <StatusBadge status={t.status} />
              </div>
              {t.description && <p className="mt-1 text-slate-600">{t.description}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
                {leader && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <UserAvatar name={t.assignee_name} size={20} />{t.assignee_name}
                  </span>
                )}
                {leader && <span className="text-slate-300" aria-hidden="true">·</span>}
                <span className="capitalize">{t.priority} priority</span>
                {t.deadline && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className={`tabular-nums ${late ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
                      {late ? 'Overdue · ' : 'Due '}{new Date(t.deadline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                  </>
                )}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setOpen(open === t.id ? null : t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    open === t.id
                      ? 'bg-ink text-white hover:bg-slate-800'
                      : 'border border-teal-700/20 bg-teal-50 text-teal-800 hover:bg-teal-100'
                  }`}
                >
                  {open === t.id ? 'Hide details' : 'View details'}
                </button>
                {leader && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(t)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(t)}
                      className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
              {open === t.id && <TaskDetail task={t} leader={leader} onChanged={load} />}
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete task"
        message={deleting ? `Delete "${deleting.title}"? Its history stays in the contribution log.` : ''}
        confirmLabel="Delete"
        danger
        onConfirm={() => deleting && remove(deleting)}
        onCancel={() => setDeleting(null)}
      />
    </Panel>
  )
}
