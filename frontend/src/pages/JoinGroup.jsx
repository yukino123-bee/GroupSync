import { useState } from 'react'
import api from '../api/client'
import Field from '../components/Field'
import { errorText } from './errorText'

export default function JoinGroup({ onDone }) {
  const [code, setCode] = useState('')
  const [preview, setPreview] = useState(null)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const find = async (e) => {
    e.preventDefault()
    setError('')
    try {
      setPreview((await api.get(`/groups/lookup/${encodeURIComponent(code.trim())}`)).data)
    } catch (err) {
      setPreview(null)
      setError(errorText(err))
    }
  }

  const send = async () => {
    setError('')
    try {
      await api.post('/groups/join', { group_code: code })
      setSent(true)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <div className="space-y-4 card p-6">
      <h2 className="text-lg font-semibold text-slate-800">Join a group</h2>
      <form onSubmit={find} className="flex items-end gap-3">
        <div className="flex-1">
          <Field label="Group ID" required value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <button className="rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">Find</button>
      </form>
      {preview && !sent && (
        <div className="rounded bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold">{preview.name}</p>
          <p>Project: {preview.project_title}</p>
          <p>Leader: {preview.leader_name} · {preview.member_count} member(s)</p>
          <button onClick={send} className="mt-3 rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">
            Send join request
          </button>
        </div>
      )}
      {sent && <p className="text-sm text-green-700">Request sent. Wait for the group leader to approve it.</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button onClick={onDone} className="rounded border px-4 py-2 text-slate-700 hover:bg-slate-100">Close</button>
    </div>
  )
}
