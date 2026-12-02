import { useState } from 'react'
import api from '../api/client'
import Field from '../components/Field'
import { errorText } from './errorText'

const pad = (n) => String(n).padStart(2, '0')
// ISO (UTC) -> value for <input type="datetime-local"> in the user's timezone
const toLocalInput = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function TaskForm({ groupId, members, task, onSaved, onCancel }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    assignee_id: task?.assignee_id || members[0]?.user_id || '',
    priority: task?.priority || 'medium',
    deadline: toLocalInput(task?.deadline),
  })
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const body = {
      ...form,
      assignee_id: Number(form.assignee_id),
      description: form.description || null,
      deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
    }
    try {
      if (task) await api.put(`/groups/${groupId}/tasks/${task.id}`, body)
      else await api.post(`/groups/${groupId}/tasks`, body)
      onSaved()
    } catch (err) {
      setError(errorText(err))
    }
  }

  const select = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-teal-600 focus:outline-none'

  return (
    <form onSubmit={submit} className="space-y-4 rounded bg-slate-50 p-4">
      <Field label="Task title" required value={form.title} onChange={set('title')} />
      <label className="block text-sm font-medium text-slate-700">
        Description / instructions
        <textarea rows={3} value={form.description} onChange={set('description')} className={select} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-slate-700">
          Assign to
          <select value={form.assignee_id} onChange={set('assignee_id')} className={select}>
            {members.map((m) => (
              <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Priority
          <select value={form.priority} onChange={set('priority')} className={select}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <Field label="Deadline" type="datetime-local" value={form.deadline} onChange={set('deadline')} />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-3">
        <button className="rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">Save task</button>
        <button type="button" onClick={onCancel} className="rounded border px-4 py-2 text-slate-700 hover:bg-slate-100">Cancel</button>
      </div>
    </form>
  )
}
