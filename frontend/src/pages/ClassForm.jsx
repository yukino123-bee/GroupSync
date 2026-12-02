import { useState } from 'react'
import api from '../api/client'
import Field from '../components/Field'
import { errorText } from './errorText'

const empty = { name: '', academic_year: '', year_level: '', section: '', description: '' }

export default function ClassForm({ cls, onSaved, onCancel }) {
  const [form, setForm] = useState(cls ? { ...empty, ...cls } : empty)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const body = { ...form, section: form.section || null, description: form.description || null }
      const { data } = cls ? await api.put(`/classes/${cls.id}`, body) : await api.post('/classes', body)
      onSaved(data)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 card p-6">
      <h2 className="text-lg font-semibold text-slate-800">{cls ? 'Edit class' : 'New class'}</h2>
      <Field label="Class name / subject" required value={form.name} onChange={set('name')} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Academic year" placeholder="2026-2027" required value={form.academic_year} onChange={set('academic_year')} />
        <Field label="Year level" required value={form.year_level} onChange={set('year_level')} />
        <Field label="Section (optional)" value={form.section || ''} onChange={set('section')} />
      </div>
      <label className="block text-sm font-medium text-slate-700">
        Description (optional)
        <textarea
          rows={3}
          value={form.description || ''}
          onChange={set('description')}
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
