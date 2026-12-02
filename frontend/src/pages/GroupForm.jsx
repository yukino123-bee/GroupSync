import { useState } from 'react'
import api from '../api/client'
import Field from '../components/Field'
import { errorText } from './errorText'

const empty = { name: '', project_title: '', project_description: '', subject: '' }

export default function GroupForm({ group, onSaved, onCancel }) {
  const [form, setForm] = useState(group ? { ...empty, ...group } : empty)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const body = {
      name: form.name,
      project_title: form.project_title,
      project_description: form.project_description || null,
      subject: form.subject || null,
    }
    try {
      const { data } = group ? await api.put(`/groups/${group.id}`, body) : await api.post('/groups', body)
      onSaved(data)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 card p-6">
      <h2 className="text-lg font-semibold text-slate-800">{group ? 'Edit group' : 'Create group'}</h2>
      <Field label="Group name" required value={form.name} onChange={set('name')} />
      <Field label="Project title" required value={form.project_title} onChange={set('project_title')} />
      <Field label="Subject / class (optional)" value={form.subject || ''} onChange={set('subject')} />
      <label className="block text-sm font-medium text-slate-700">
        Project description (optional)
        <textarea
          rows={3}
          value={form.project_description || ''}
          onChange={set('project_description')}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-teal-600 focus:outline-none"
        />
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-3">
        <button className="rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">Save</button>
        <button type="button" onClick={onCancel} className="rounded border px-4 py-2 text-slate-700 hover:bg-slate-100">
          Cancel
        </button>
      </div>
    </form>
  )
}
