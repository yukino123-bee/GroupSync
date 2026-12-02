import { useState } from 'react'
import api from '../api/client'
import Field from '../components/Field'
import { errorText } from './errorText'

// Teacher: post an assignment to all groups in a class OR to a specific group
export default function AssignmentForm({ classId, groupId, groups = [], onPosted, onCancel, bare = false }) {
  const [target, setTarget] = useState(groupId ? `group:${groupId}` : 'all')
  const [form, setForm] = useState({ title: '', instructions: '', due_date: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    const isGroup = groupId ? true : target.startsWith('group:')
    const payload = {
      type: isGroup ? 'group' : 'class',
      class_id: isGroup ? undefined : Number(classId),
      group_id: isGroup ? Number(groupId || target.split(':')[1]) : undefined,
      title: form.title,
      instructions: form.instructions,
      due_date: form.due_date ? form.due_date : null,
    }
    try {
      await api.post('/assignments', payload)
      setForm({ title: '', instructions: '', due_date: '' })
      if (!groupId) setTarget('all')
      onPosted?.()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className={bare ? 'space-y-3' : 'space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4'}
    >
      {!groupId && groups.length > 0 && (
        <label className="block text-sm font-medium text-slate-700">
          Assign to
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:border-teal-600 focus:outline-none"
          >
            <option value="all">All groups in this class</option>
            {groups.map((g) => (
              <option key={g.id ?? g.group_id} value={`group:${g.id ?? g.group_id}`}>
                Specific group: {g.name ?? g.group_name}
              </option>
            ))}
          </select>
        </label>
      )}

      <Field
        label="Assignment title"
        required
        minLength={2}
        placeholder="e.g. Sprint 2 Deliverable & Documentation"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />

      <label className="block text-sm font-medium text-slate-700">
        Instructions
        <textarea
          required
          rows={3}
          placeholder="Describe requirements, expected files, and grading criteria..."
          value={form.instructions}
          onChange={(e) => setForm({ ...form, instructions: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Due date <span className="font-normal text-slate-400">(optional)</span>
        <input
          type="datetime-local"
          value={form.due_date}
          onChange={(e) => setForm({ ...form, due_date: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:border-teal-600 focus:outline-none"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
        )}
        <button
          disabled={busy}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {busy ? 'Posting...' : 'Post assignment'}
        </button>
      </div>
    </form>
  )
}
