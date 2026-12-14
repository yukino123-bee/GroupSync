import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import EmptyState from '../components/EmptyState'
import PageState from '../components/PageState'
import StatusBadge from '../components/StatusBadge'
import TaskDetail from './TaskDetail'
import { errorText } from './errorText'

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

const isOpen = (s) => s === 'pending' || s === 'revision_required'
const isReview = (s) => s === 'submitted' || s === 'under_review'
const isDone = (s) => s === 'approved' || s === 'finalized'

const PRIORITY_DOT = {
  high: 'bg-red-500',
  medium: 'bg-amber-500',
  low: 'bg-slate-400',
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

export default function MyTasks() {
  const [tasks, setTasks] = useState(null)
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now())
  const [query, setQuery] = useState('')
  const [groupFilter, setGroupFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortBy, setSortBy] = useState('deadline')
  const [expanded, setExpanded] = useState(null)

  const load = useCallback(() => {
    api.get('/tasks/mine').then(
      (r) => setTasks(r.data),
      (err) => setError(errorText(err)),
    )
  }, [])

  useEffect(load, [load])

  const groups = useMemo(() => {
    if (!tasks) return []
    const map = new Map()
    tasks.forEach((t) => map.set(t.group_id, t.group_name))
    return Array.from(map.entries())
  }, [tasks])

  const counts = useMemo(() => {
    if (!tasks) return { all: 0, open: 0, review: 0, done: 0, overdue: 0 }
    return tasks.reduce(
      (acc, t) => {
        const late = t.deadline && new Date(t.deadline).getTime() < now && !isDone(t.status)
        return {
          all: acc.all + 1,
          open: acc.open + (isOpen(t.status) ? 1 : 0),
          review: acc.review + (isReview(t.status) ? 1 : 0),
          done: acc.done + (isDone(t.status) ? 1 : 0),
          overdue: acc.overdue + (late ? 1 : 0),
        }
      },
      { all: 0, open: 0, review: 0, done: 0, overdue: 0 },
    )
  }, [tasks, now])

  const filtered = useMemo(() => {
    if (!tasks) return []
    const q = query.trim().toLowerCase()
    const list = tasks.filter((t) => {
      if (groupFilter !== 'all' && String(t.group_id) !== groupFilter) return false
      if (statusFilter === 'open' && !isOpen(t.status)) return false
      if (statusFilter === 'review' && !isReview(t.status)) return false
      if (statusFilter === 'done' && !isDone(t.status)) return false
      if (q && !`${t.title} ${t.description || ''} ${t.group_name}`.toLowerCase().includes(q)) return false
      return true
    })
    if (sortBy === 'priority') {
      return [...list].sort((a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9))
    }
    return list
  }, [tasks, query, groupFilter, statusFilter, sortBy])

  const summaryTabs = [
    { id: 'all', label: 'Assigned', value: counts.all },
    { id: 'open', label: 'Action needed', value: counts.open, accent: counts.open > 0 ? 'text-amber-700' : '' },
    { id: 'review', label: 'In review', value: counts.review },
    { id: 'done', label: 'Completed', value: counts.done, accent: counts.done > 0 ? 'text-teal-800' : '' },
  ]

  return (
    <main className="p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
        {/* Desktop header + summary strip */}
        <header className="hidden space-y-5 border-b border-slate-200 pb-6 md:block">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                My tasks
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Review assignments, check feedback, and submit work across all your groups.
              </p>
            </div>
            {counts.overdue > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                <span className="h-2 w-2 rounded-full bg-red-600" aria-hidden="true" />
                {counts.overdue} overdue
              </span>
            )}
          </div>

          {tasks && (
            <div className="grid grid-cols-2 divide-x divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-4">
              {summaryTabs.map((item) => {
                const active = statusFilter === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStatusFilter(item.id)}
                    className={`px-4 py-3 text-left transition ${
                      active ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className="block text-xs font-medium text-slate-500">{item.label}</span>
                    <span className={`mt-1 block font-display text-2xl font-extrabold tabular-nums ${item.accent || 'text-ink'}`}>
                      {item.value}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </header>

        <PageState data={tasks} error={error} />

        {/* Mobile layout matching MyTasksScreen */}
        {tasks && (
          <div className="space-y-3 md:hidden">
            {tasks.length > 0 && (
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                {summaryTabs.map((item) => {
                  const active = statusFilter === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStatusFilter(item.id)}
                      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-[#E6EDF2] bg-white text-slate-600'
                      }`}
                    >
                      {item.label} ({item.value})
                    </button>
                  )
                })}
              </div>
            )}

            {tasks.length === 0 ? (
              <div className="card p-4">
                <EmptyState title="No assigned tasks">
                  Tasks assigned to you will appear here.
                </EmptyState>
              </div>
            ) : filtered.length === 0 ? (
              <div className="card p-6 text-center text-sm text-slate-500">
                No tasks match your current filter.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {filtered.map((t) => {
                  const late = t.deadline && new Date(t.deadline).getTime() < now && !isDone(t.status)
                  const isExpanded = expanded === t.id
                  return (
                    <li key={t.id} className="card p-4">
                      <button
                        type="button"
                        onClick={() => setExpanded(isExpanded ? null : t.id)}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[15px] font-bold text-ink">{t.title}</span>
                          <StatusBadge status={t.status} />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                          {t.group_name} · Priority: {t.priority}
                          {t.deadline ? (
                            <span className={late ? ' font-semibold text-red-700' : ''}>
                              {' · '}{late ? 'Overdue ' : 'Due '}{when(t.deadline)}
                            </span>
                          ) : ' · Due —'}
                        </p>
                      </button>

                      {isExpanded && (
                        <div className="mt-3 border-t border-slate-100 pt-3">
                          <TaskDetail task={t} leader={false} onChanged={load} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}

        {/* Desktop card table */}
        {tasks && (
          <section className="hidden card overflow-hidden md:block">
            {/* Integrated toolbar */}
            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <h2 className="font-display text-base font-bold text-ink">
                {summaryTabs.find((s) => s.id === statusFilter)?.label || 'Assigned'} tasks
                <span className="ml-2 font-sans text-sm font-medium tabular-nums text-slate-500">
                  {filtered.length}
                </span>
              </h2>

              {tasks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search tasks..."
                    aria-label="Search tasks"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-ink placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none sm:w-48"
                  />
                  {groups.length > 1 && (
                    <select
                      value={groupFilter}
                      onChange={(e) => setGroupFilter(e.target.value)}
                      aria-label="Filter by group"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
                    >
                      <option value="all">All groups</option>
                      {groups.map(([gid, gname]) => (
                        <option key={gid} value={String(gid)}>{gname}</option>
                      ))}
                    </select>
                  )}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort tasks"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="deadline">Sort: Due date</option>
                    <option value="priority">Sort: Priority</option>
                  </select>
                </div>
              )}
            </div>

            {tasks.length === 0 ? (
              <div className="p-6">
                <EmptyState title="No tasks assigned to you">
                  When your group leader assigns you a task, it will show up here.
                </EmptyState>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No tasks match your current filter.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filtered.map((t) => {
                  const late = t.deadline && new Date(t.deadline).getTime() < now && !isDone(t.status)
                  const isExpanded = expanded === t.id
                  return (
                    <li key={t.id} className="px-5 py-4 transition-colors hover:bg-slate-50/50 sm:px-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${PRIORITY_DOT[t.priority] || 'bg-slate-400'}`}
                              title={`${t.priority} priority`}
                              aria-hidden="true"
                            />
                            <p className="truncate font-display text-base font-bold text-ink">{t.title}</p>
                          </div>
                          {t.description && (
                            <p className="mt-0.5 pl-4 line-clamp-1 text-sm text-slate-600">{t.description}</p>
                          )}
                          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 pl-4 text-xs text-slate-500">
                            <span className="font-semibold text-teal-800">{t.group_name}</span>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="capitalize">{t.priority} priority</span>
                            {t.deadline && (
                              <>
                                <span className="text-slate-300" aria-hidden="true">·</span>
                                <span className={`tabular-nums ${late ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
                                  {late ? 'Overdue · ' : 'Due '}{when(t.deadline)}
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2 pl-4 sm:pl-0">
                          <StatusBadge status={t.status} />
                          <button
                            type="button"
                            onClick={() => setExpanded(isExpanded ? null : t.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              isExpanded
                                ? 'bg-ink text-white hover:bg-slate-800'
                                : 'border border-teal-700/20 bg-teal-50 text-teal-800 hover:bg-teal-100'
                            }`}
                          >
                            {isExpanded ? 'Hide details' : 'View details'}
                          </button>
                          <Link
                            to={`/student/groups/${t.group_id}`}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Group
                          </Link>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 pl-4">
                          <TaskDetail task={t} leader={false} onChanged={load} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </main>
  )
}
