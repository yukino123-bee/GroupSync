import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/client'
import Panel from '../components/Panel'
import StatusBadge from '../components/StatusBadge'
import { download } from './download'
import { errorText } from './errorText'

const kb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)
const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const input = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-teal-600 focus:outline-none'

export default function ProjectSubmissions({ group }) {
  const leader = group.my_role === 'leader'
  const base = `/groups/${group.id}/project-submissions`
  const [versions, setVersions] = useState(null)
  const [form, setForm] = useState({ project_title: group.project_title, project_description: group.project_description || '', notes: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState([])
  const fileInputRef = useRef(null)

  const load = useCallback(() => {
    api.get(base).then((r) => setVersions(r.data), (err) => setError(errorText(err)))
  }, [base])

  useEffect(load, [load])

  const latest = versions?.find((version) => version.class_id === group.class_id)
  const nextVersion = (versions?.[0]?.version || 0) + 1
  const canSubmit = leader && group.class_id && (!latest || latest.status === 'needs_revision')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const data = new FormData(e.target)
    if (![...data.getAll('files')].some((f) => f.name)) return setError('Choose at least one file')
    setBusy(true)
    try {
      await api.post(base, data)
      e.target.reset()
      setSelectedFiles([])
      load()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <Panel title="Final project">
      {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}

      {canSubmit && (
        <form onSubmit={submit} className="mb-4 space-y-3 rounded bg-slate-50 p-4 text-sm">
          <p className="font-medium text-slate-700">{versions?.length ? `Submit version ${nextVersion}` : 'Submit the final project to your teacher'}</p>
          <label className="block font-medium text-slate-700">
            Project title
            <input name="project_title" required minLength={2} value={form.project_title} onChange={set('project_title')} className={input} />
          </label>
          <label className="block font-medium text-slate-700">
            Description
            <textarea name="project_description" rows={2} value={form.project_description} onChange={set('project_description')} className={input} />
          </label>
          <label className="block font-medium text-slate-700">
            Notes for the teacher (optional)
            <textarea name="notes" rows={2} value={form.notes} onChange={set('notes')} className={input} />
          </label>
          <div>
            <span className="block font-medium text-slate-700">Project files</span>
            <input
              ref={fileInputRef}
              type="file"
              name="files"
              multiple
              aria-label="Project files"
              className="sr-only"
              onChange={(event) => setSelectedFiles(Array.from(event.target.files || []))}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-1 flex w-full items-center justify-between gap-3 rounded border border-dashed border-slate-300 bg-white px-3 py-3 text-left transition hover:border-teal-600 hover:bg-teal-50 focus-visible:border-teal-600"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span aria-hidden="true" className="text-lg leading-none text-teal-700">＋</span>
                  {selectedFiles.length ? 'Add more files' : 'Choose project files'}
                </span>
                <span className="mt-0.5 block truncate text-xs font-normal text-slate-500">
                  {selectedFiles.length ? `${selectedFiles.length} file${selectedFiles.length === 1 ? '' : 's'} selected` : 'Attach one or more files for your teacher'}
                </span>
              </span>
              <span className="shrink-0 rounded bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800">Browse</span>
            </button>
            {selectedFiles.length > 0 && (
              <ul className="mt-2 space-y-1" aria-label="Selected project files">
                {selectedFiles.map((file) => (
                  <li key={`${file.name}-${file.size}-${file.lastModified}`} className="flex min-w-0 items-center gap-2 rounded bg-white px-2.5 py-1.5 text-xs text-slate-600">
                    <span aria-hidden="true" className="text-teal-700">•</span>
                    <span className="truncate">{file.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button disabled={busy} className="rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800 disabled:opacity-50">
            {busy ? 'Submitting...' : 'Submit to teacher'}
          </button>
        </form>
      )}
      {leader && !group.class_id && (
        <p className="mb-3 text-sm text-slate-500">Enroll the group in a class before submitting the final project.</p>
      )}
      {leader && latest && latest.status !== 'needs_revision' && (
        <p className="mb-3 text-sm text-slate-500">
          Version {latest.version} is {latest.status.replace(/_/g, ' ')}. You can submit a new version if the teacher asks for a revision.
        </p>
      )}

      {versions?.length === 0 && <p className="text-sm text-slate-500">Nothing submitted yet.</p>}
      <ul className="space-y-3">
        {versions?.map((v) => (
          <li key={v.id} className="rounded border border-slate-200 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-800">Version {v.version} · {v.project_title}</span>
              <StatusBadge status={v.status} />
            </div>
            <p className="text-xs text-slate-500">{v.class_name} · {v.submitted_by_name} · {when(v.submitted_at)}</p>
            {v.project_description && <p className="mt-1 text-slate-600">{v.project_description}</p>}
            {v.notes && <p className="text-slate-600">Notes: {v.notes}</p>}
            {v.evaluation && (
              <div className="mt-2 rounded bg-slate-50 p-2">
                <p className="font-medium text-slate-800">Grade: {v.evaluation.grade}/{v.evaluation.max_grade}</p>
                <p className="text-slate-600">{v.evaluation.feedback}</p>
                <p className="text-xs text-slate-500">{v.evaluation.evaluated_by_name} · {when(v.evaluation.evaluated_at)}</p>
              </div>
            )}
            {v.files.map((f) => (
              <button key={f.id} onClick={() => download(`${base}/${v.id}/files/${f.id}/download`, f.file_name).catch((e) => setError(errorText(e)))}
                className="block text-teal-700 hover:underline">{f.file_name} ({kb(f.file_size)})</button>
            ))}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
