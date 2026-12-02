import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import CodeChip from '../components/CodeChip'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { PlusIcon } from '../components/icons'
import PageHeader from '../components/PageHeader'
import ClassForm from './ClassForm'
import { errorText } from './errorText'

export default function TeacherClasses() {
  const [classes, setClasses] = useState(null)
  const [showArchived, setShowArchived] = useState(false)
  const [editing, setEditing] = useState(null) // null = closed, {} = new, class = edit
  const [archiving, setArchiving] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api
      .get('/classes', { params: { include_archived: showArchived } })
      .then((r) => setClasses(r.data))
      .catch((err) => setError(errorText(err)))
  }, [showArchived])

  useEffect(load, [load])

  const archive = async (c) => {
    try {
      await api.post(`/classes/${c.id}/archive`)
      setArchiving(null)
      load()
    } catch (err) {
      setArchiving(null)
      setError(errorText(err))
    }
  }

  const saved = () => {
    setEditing(null)
    load()
  }

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader title="My classes" subtitle="Share a Class ID so groups can enroll.">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="accent-teal-700" />
            Show archived
          </label>
          <button onClick={() => setEditing({})} className="flex items-center gap-2 rounded bg-teal-700 px-4 py-2.5 font-semibold text-white shadow hover:bg-teal-800"><PlusIcon />New class</button>
        </PageHeader>

        {editing && (
          <ClassForm cls={editing.id ? editing : null} onSaved={saved} onCancel={() => setEditing(null)} />
        )}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {classes === null && !error && <p className="text-slate-500">Loading...</p>}
        {classes?.length === 0 && (
          <EmptyState title="No classes yet" action={<button onClick={() => setEditing({})} className="rounded bg-teal-700 px-4 py-2.5 font-semibold text-white hover:bg-teal-800">Create your first class</button>}>
            Create one to get a Class ID your students can use.
          </EmptyState>
        )}

        <ul className="grid gap-5 sm:grid-cols-2">
          {classes?.map((c) => (
            <li key={c.id} className={`card p-5 ${c.archived_at ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-teal-700">{c.academic_year} · {c.year_level}{c.section && ` · ${c.section}`}</p>
                  <h2 className="mt-1 text-xl font-extrabold text-ink">{c.name}</h2>
                </div>
                {c.archived_at && <span className="rounded-sm bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Archived</span>}
              </div>
              {c.description && <p className="mt-2 text-sm text-slate-600">{c.description}</p>}
              <div className="mt-4"><CodeChip label="Class ID" code={c.class_code} /></div>
              {!c.archived_at && (
                <div className="mt-4 flex gap-3 border-t border-slate-100 pt-4 text-sm font-semibold">
                  <Link to={`/teacher/classes/${c.id}`} className="rounded bg-teal-700 px-4 py-2 text-white hover:bg-teal-800">Open class</Link>
                  <button onClick={() => setEditing(c)} className="rounded border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50">Edit</button>
                  <button onClick={() => setArchiving(c)} className="px-2 py-2 text-red-700 hover:underline">Archive</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      <ConfirmDialog
        open={Boolean(archiving)}
        title="Archive class"
        message={archiving ? `Archive "${archiving.name}"? You can still view it later under archived classes.` : ''}
        confirmLabel="Archive"
        danger
        onConfirm={() => archiving && archive(archiving)}
        onCancel={() => setArchiving(null)}
      />
    </main>
  )
}
