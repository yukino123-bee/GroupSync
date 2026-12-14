import { useEffect, useState } from 'react'
import api from '../api/client'
import { useAuth } from '../auth/AuthContext'
import EmptyState from '../components/EmptyState'
import AssignmentForm from './AssignmentForm'
import AssignmentList from './AssignmentList'
import { errorText } from './errorText'

export default function AssignmentsPage() {
  const { user } = useAuth()
  const isTeacher = user.role === 'teacher'
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState('')
  const [groups, setGroups] = useState([])
  const [reloadKey, setReloadKey] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isTeacher) return
    api.get('/classes').then(
      (r) => {
        setClasses(r.data)
        if (r.data.length > 0) setSelectedClass(String(r.data[0].id))
      },
      (err) => setError(errorText(err)),
    )
  }, [isTeacher])

  useEffect(() => {
    if (!isTeacher || !selectedClass) {
      setGroups([])
      return
    }
    api.get(`/classes/${selectedClass}/groups`).then(
      (r) => setGroups(r.data),
      () => setGroups([]),
    )
  }, [isTeacher, selectedClass])

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
        <header className="hidden border-b border-slate-200 pb-6 md:block">
          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
            Assignments
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {isTeacher
              ? 'Post assignments to every group in a class or target a specific group.'
              : 'All assignments posted by your teachers for your classes and groups.'}
          </p>
        </header>

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {isTeacher ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Composer */}
            <aside className="lg:sticky lg:top-6 lg:col-span-5">
              <section className="card overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="font-display text-base font-bold text-ink sm:text-lg">Post an assignment</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Choose a class, then send to all enrolled groups or one specific group.
                  </p>
                </div>

                <div className="space-y-4 p-5 sm:px-6">
                  {classes.length === 0 ? (
                    <EmptyState title="No active classes">
                      Create a class first before posting assignments.
                    </EmptyState>
                  ) : (
                    <>
                      <label className="block text-sm font-medium text-slate-700">
                        Class
                        <select
                          value={selectedClass}
                          onChange={(e) => setSelectedClass(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-ink focus:border-teal-600 focus:outline-none"
                        >
                          {classes.map((c) => (
                            <option key={c.id} value={String(c.id)}>
                              {c.name} ({c.academic_year})
                            </option>
                          ))}
                        </select>
                      </label>

                      <AssignmentForm
                        key={selectedClass}
                        classId={Number(selectedClass)}
                        groups={groups}
                        bare
                        onPosted={() => setReloadKey((k) => k + 1)}
                      />
                    </>
                  )}
                </div>
              </section>
            </aside>

            {/* Saved assignments list */}
            <div className="lg:col-span-7">
              <section className="card overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="font-display text-base font-bold text-ink sm:text-lg">Posted assignments</h2>
                </div>
                <div className="p-5 sm:px-6">
                  <AssignmentList
                    reloadKey={reloadKey}
                    canDelete
                    empty="Assignments you post to your classes or groups will stay saved here."
                  />
                </div>
              </section>
            </div>
          </div>
        ) : (
          <section className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2 className="font-display text-base font-bold text-ink sm:text-lg">Assigned to your groups</h2>
            </div>
            <div className="p-5 sm:px-6">
              <AssignmentList empty="No assignments from your teachers yet." />
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
