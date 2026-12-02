import { useState } from 'react'
import api from '../api/client'
import Field from '../components/Field'
import { errorText } from './errorText'

// Teacher: post to a whole class (classId) or to a single group (groupId)
export default function AnnounceForm({ classId, groupId, onPosted, onCancel, bare = false }) {
  const [form, setForm] = useState({ title: '', message: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const target = groupId ? { type: 'group', group_id: groupId } : { type: 'class', class_id: classId }
    try {
      await api.post('/announcements', { ...target, ...form })
      setForm({ title: '', message: '' })
      onPosted()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className={bare ? 'space-y-3' : 'space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4'}
    >
      <Field
        label="Title"
        required
        placeholder="e.g. Midterm demo schedule"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
      />
      <label className="block text-sm font-medium text-slate-700">
        Message
        <textarea
          required
          rows={3}
          placeholder="Write an announcement..."
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
        />
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex items-center justify-end gap-2">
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
          {busy ? 'Publishing...' : 'Publish'}
        </button>
      </div>
    </form>
  )
}
