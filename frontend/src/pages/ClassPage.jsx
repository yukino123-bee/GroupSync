import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/client'
import CodeChip from '../components/CodeChip'
import ConfirmDialog from '../components/ConfirmDialog'
import ContributionsModal from '../components/ContributionsModal'
import EmptyState from '../components/EmptyState'
import Eyebrow from '../components/Eyebrow'
import UserAvatar from '../components/UserAvatar'
import AnnounceForm from './AnnounceForm'
import AnnouncementList from './AnnouncementList'
import AssignmentForm from './AssignmentForm'
import AssignmentList from './AssignmentList'
import { errorText } from './errorText'

export default function ClassPage() {
  const { id } = useParams()
  const [cls, setCls] = useState(null)
  const [requests, setRequests] = useState([])
  const [groups, setGroups] = useState([])
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState(null) // group open in the contributions modal
  const [removing, setRemoving] = useState(null) // group pending removal confirmation
  const [announcing, setAnnouncing] = useState(null) // group currently being messaged inline
  const [sideTab, setSideTab] = useState('assignments') // 'assignments' | 'announcements'
  const [posts, setPosts] = useState(0) // bumps to reload the announcement feed
  const [assignmentBump, setAssignmentBump] = useState(0) // bumps to reload the assignments feed

  const load = useCallback(() => {
    Promise.all([
      api.get(`/classes/${id}`),
      api.get(`/classes/${id}/enrollment-requests`),
      api.get(`/classes/${id}/groups`),
    ]).then(
      ([c, r, g]) => {
        setCls(c.data)
        setRequests(r.data)
        setGroups(g.data)
      },
      (err) => setError(errorText(err)),
    )
  }, [id])

  useEffect(load, [load])

  const act = async (fn) => {
    setError('')
    try {
      await fn()
      load()
    } catch (err) {
      setError(errorText(err))
    }
  }

  if (error && !cls) return <p role="alert" className="p-8 text-red-600">{error}</p>
  if (!cls) return <p className="p-8 text-slate-500">Loading...</p>

  const totalMembers = groups.reduce((sum, g) => sum + (g.member_count || 0), 0)

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link
          to="/teacher/classes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-800 hover:underline"
        >
          <span aria-hidden="true">←</span>
          <span>My classes</span>
        </Link>

        {/* Mobile summary card matching ClassDetailScreen */}
        <header className="card p-4 md:hidden">
          <h1 className="font-display text-[17px] font-extrabold text-ink">{cls.name}</h1>
          <p className="mt-1 text-xs text-slate-500">
            {cls.academic_year} · {cls.year_level}{cls.section ? ` (${cls.section})` : ''}
          </p>
          {cls.description && <p className="mt-1.5 text-xs text-slate-600">{cls.description}</p>}
          <div className="mt-3">
            <CodeChip label="Class Code" code={cls.class_code} />
          </div>
          <p className="mt-2.5 text-xs text-slate-500">
            {groups.length} group{groups.length === 1 ? '' : 's'} · {totalMembers} student{totalMembers === 1 ? '' : 's'}
            {requests.length > 0 && <span className="font-semibold text-amber-700"> · {requests.length} pending</span>}
          </p>
        </header>

        {/* Desktop open editorial header */}
        <header className="hidden border-b border-slate-200 pb-6 md:block">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <Eyebrow>
                {cls.academic_year} · {cls.year_level}{cls.section && ` · Section ${cls.section}`}
              </Eyebrow>
              <h1 className="mt-1.5 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                {cls.name}
              </h1>
              {cls.description && (
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{cls.description}</p>
              )}
            </div>
            <div className="shrink-0">
              <CodeChip label="Class ID" code={cls.class_code} />
            </div>
          </div>

          <dl className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
            <div className="flex items-baseline gap-1.5">
              <dt className="sr-only">Enrolled groups</dt>
              <dd className="font-display text-lg font-bold tabular-nums text-ink">{groups.length}</dd>
              <span>enrolled group{groups.length === 1 ? '' : 's'}</span>
            </div>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <div className="flex items-baseline gap-1.5">
              <dt className="sr-only">Total students</dt>
              <dd className="font-display text-lg font-bold tabular-nums text-ink">{totalMembers}</dd>
              <span>student{totalMembers === 1 ? '' : 's'}</span>
            </div>
            {requests.length > 0 && (
              <>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <div className="flex items-center gap-1.5 font-medium text-amber-800">
                  <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                  <span>{requests.length} enrollment request{requests.length === 1 ? '' : 's'} waiting</span>
                </div>
              </>
            )}
          </dl>
        </header>

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {/* Asymmetric 2-column workspace: roster & requests on left, announcements on right */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {requests.length > 0 && (
              <section className="rounded-2xl border border-amber-200/90 bg-amber-50/40 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-ink">
                    Enrollment requests
                    <span className="ml-2 text-sm font-semibold tabular-nums text-amber-800">({requests.length})</span>
                  </h2>
                </div>
                <ul className="divide-y divide-amber-200/60">
                  {requests.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-sm">
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar name={r.group_name} size={38} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{r.group_name}</p>
                          <p className="truncate text-xs text-slate-600">{r.project_title}</p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          onClick={() => act(() => api.post(`/enrollments/${r.id}/approve`))}
                          className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => act(() => api.post(`/enrollments/${r.id}/reject`))}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-red-300 hover:text-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                <h2 className="font-display text-base font-bold text-ink sm:text-lg">
                  Enrolled groups
                  <span className="ml-2 font-sans text-sm font-medium tabular-nums text-slate-500">
                    {groups.length}
                  </span>
                </h2>
              </div>

              {groups.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="No groups enrolled yet">
                    Share the Class ID above with your students so their leader can request enrollment.
                  </EmptyState>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {groups.map((g) => {
                    const isMessaging = announcing === g.id
                    return (
                      <li key={g.id} className="px-5 py-4 transition-colors hover:bg-slate-50/60 sm:px-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3.5">
                            <UserAvatar name={g.name} size={42} />
                            <div className="min-w-0">
                              <p className="truncate font-display text-base font-bold text-ink">{g.name}</p>
                              <p className="truncate text-sm text-slate-600">{g.project_title}</p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                Led by {g.leader_name} · {g.member_count} member{g.member_count === 1 ? '' : 's'}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <button
                              onClick={() => setViewing(g)}
                              className="rounded-lg border border-teal-700/20 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                            >
                              Contributions
                            </button>
                            <button
                              onClick={() => setAnnouncing(isMessaging ? null : g.id)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                isMessaging
                                  ? 'bg-ink text-white hover:bg-slate-800'
                                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {isMessaging ? 'Close' : 'Message'}
                            </button>
                            <button
                              onClick={() => setRemoving(g)}
                              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {isMessaging && (
                          <div className="mt-4 border-t border-slate-100 pt-4">
                            <p className="mb-2 text-xs font-semibold text-slate-600">
                              Send announcement to {g.name}
                            </p>
                            <AnnounceForm
                              groupId={g.id}
                              onPosted={() => { setAnnouncing(null); setPosts(posts + 1) }}
                              onCancel={() => setAnnouncing(null)}
                            />
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </div>

          {/* Right column: Assignments & Announcements tabs */}
          <aside className="lg:sticky lg:top-6 lg:col-span-5">
            <section className="card overflow-hidden">
              <div className="flex border-b border-slate-200 bg-slate-50/60 px-5 sm:px-6" role="tablist" aria-label="Class posts">
                {[
                  ['assignments', 'Assignments'],
                  ['announcements', 'Announcements'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={sideTab === key}
                    onClick={() => setSideTab(key)}
                    className={`-mb-px mr-6 border-b-2 py-3.5 text-sm font-semibold transition ${
                      sideTab === key
                        ? 'border-teal-700 text-ink'
                        : 'border-transparent text-slate-500 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {sideTab === 'assignments' ? (
                <>
                  <div className="border-b border-slate-100 bg-slate-50/50 p-5 sm:px-6">
                    <AssignmentForm
                      classId={Number(id)}
                      groups={groups}
                      bare
                      onPosted={() => setAssignmentBump((k) => k + 1)}
                    />
                  </div>
                  <div className="p-5 sm:px-6">
                    <AssignmentList
                      params={{ class_id: id }}
                      reloadKey={assignmentBump}
                      canDelete
                      empty="No assignments posted to this class yet."
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="border-b border-slate-100 bg-slate-50/50 p-5 sm:px-6">
                    <AnnounceForm classId={Number(id)} bare onPosted={() => setPosts(posts + 1)} />
                  </div>
                  <div className="p-5 sm:px-6">
                    <AnnouncementList params={{ class_id: id }} reloadKey={posts} />
                  </div>
                </>
              )}
            </section>
          </aside>
        </div>
      </div>

      <ContributionsModal
        group={viewing}
        url={viewing ? `/classes/${id}/groups/${viewing.id}/contributions` : null}
        onClose={() => setViewing(null)}
      />

      <ConfirmDialog
        open={Boolean(removing)}
        title="Remove group from class"
        message={removing ? `Remove "${removing.name}" from this class? Its members and work will be kept.` : ''}
        confirmLabel="Remove"
        danger
        onConfirm={async () => {
          if (!removing) return
          const target = removing
          setRemoving(null)
          await act(() => api.post(`/classes/${id}/groups/${target.id}/remove`))
        }}
        onCancel={() => setRemoving(null)}
      />
    </main>
  )
}
