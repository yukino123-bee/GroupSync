import { useState } from 'react'
import api from '../api/client'
import Field from '../components/Field'
import { errorText } from './errorText'

// Leader-only: enter a Class ID, preview the class, send an enrollment request
export default function EnrollClass({ groupId, onSent }) {
  const [code, setCode] = useState('')
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')

  const find = async (e) => {
    e.preventDefault()
    setError('')
    try {
      setPreview((await api.get(`/enrollments/lookup/${encodeURIComponent(code.trim())}`)).data)
    } catch (err) {
      setPreview(null)
      setError(errorText(err))
    }
  }

  const send = async () => {
    setError('')
    try {
      await api.post(`/groups/${groupId}/enrollment`, { class_code: code })
      onSent()
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={find} className="flex items-end gap-3">
        <div className="flex-1">
          <Field label="Class ID from your teacher" required value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <button className="rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">Find</button>
      </form>
      {preview && (
        <div className="rounded bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold">{preview.name}</p>
          <p>
            {preview.academic_year} · {preview.year_level}
            {preview.section && ` · Section ${preview.section}`}
          </p>
          <p>Teacher: {preview.teacher_name}</p>
          <button onClick={send} className="mt-3 rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">
            Send enrollment request
          </button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
