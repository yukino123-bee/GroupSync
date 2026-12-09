import { useEffect, useMemo, useState } from 'react'
import api from '../api/client'
import StatusBadge from '../components/StatusBadge'
import UserAvatar from '../components/UserAvatar'
import { errorText } from './errorText'

const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const label = (a) => a.replace(/_/g, ' ')

const ACTION_META = {
  work_submitted: { text: 'submitted work for', dot: 'bg-teal-700' },
  task_approved: { text: 'approved', dot: 'bg-emerald-600' },
  task_finalized: { text: 'finalized', dot: 'bg-teal-700' },
  revision_requested: { text: 'requested revision on', dot: 'bg-amber-500' },
  task_assigned: { text: 'assigned', dot: 'bg-slate-400' },
  task_reassigned: { text: 'reassigned', dot: 'bg-amber-500' },
  task_created: { text: 'created', dot: 'bg-slate-300' },
  task_edited: { text: 'edited', dot: 'bg-slate-300' },
  task_deleted: { text: 'deleted', dot: 'bg-red-500' },
  attachment_added: { text: 'attached a file to', dot: 'bg-slate-400' },
}

const METRICS = [
  ['tasks_assigned', 'Assigned'],
  ['submissions', 'Submitted'],
  ['approved', 'Approved'],
  ['finalized', 'Finalized'],
  ['revisions_requested', 'Revisions'],
  ['tasks_created', 'Created'],
]

// Restrained, high-contrast series colors that stay harmonious with GroupSync's teal + ink palette
const SERIES = [
  { fill: 'bg-teal-700', dot: 'bg-teal-700' },
  { fill: 'bg-slate-700', dot: 'bg-slate-700' },
  { fill: 'bg-amber-600', dot: 'bg-amber-600' },
  { fill: 'bg-sky-700', dot: 'bg-sky-700' },
  { fill: 'bg-rose-700', dot: 'bg-rose-700' },
]

function memberPoints(s) {
  return (s.finalized || 0) * 3 + (s.approved || 0) * 2 + (s.submissions || 0) + (s.tasks_created || 0)
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function useAnimatedNumber(target, delayMs = 0, durationMs = 650) {
  const [val, setVal] = useState(prefersReducedMotion() ? target : 0)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setVal(target)
      return
    }
    let raf = 0
    setVal(0)
    const timer = window.setTimeout(() => {
      const start = performance.now()
      const step = (now) => {
        const t = Math.min(1, (now - start) / durationMs)
        const eased = 1 - Math.pow(1 - t, 3)
        setVal(Math.round(target * eased))
        if (t < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [target, delayMs, durationMs])

  return val
}

function MemberRow({ m, percent, series, index, isOpen, onToggle }) {
  const animated = useAnimatedNumber(percent, index * 80)
  const [barReady, setBarReady] = useState(prefersReducedMotion())
  const [showAllLog, setShowAllLog] = useState(false)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setBarReady(true)
      return
    }
    setBarReady(false)
    const id = window.setTimeout(() => setBarReady(true), 60 + index * 80)
    return () => window.clearTimeout(id)
  }, [percent, index])

  return (
    <li className="py-4 first:pt-0 last:pb-0 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={m.full_name} size={36} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-semibold text-ink">{m.full_name}</span>
              <span className="text-xs capitalize text-slate-500">{m.role.replace(/_/g, ' ')}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-display text-lg font-extrabold tabular-nums text-ink">{animated}%</span>
          <button
            type="button"
            onClick={onToggle}
            className="text-xs font-semibold text-teal-800 hover:underline"
          >
            {isOpen ? 'Hide details' : 'Details'}
          </button>
        </div>
      </div>

      {/* Single clean animated progress bar */}
      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${series.fill}`}
          style={{
            width: barReady ? `${percent}%` : '0%',
            transition: prefersReducedMotion() ? 'none' : 'width 700ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </div>

      {/* Compact editorial metric strip */}
      <dl className="mt-3 grid grid-cols-3 gap-x-4 gap-y-2 border-t border-slate-100 pt-2.5 sm:grid-cols-6">
        {METRICS.map(([k, name]) => (
          <div key={k}>
            <dt className="text-[11px] text-slate-500">{name}</dt>
            <dd className="font-semibold tabular-nums text-ink">{m.summary[k]}</dd>
          </div>
        ))}
      </dl>

      {isOpen && (
        <div className="mt-4 space-y-5 rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
          {/* Task breakdown */}
          <div>
            <div className="mb-2.5 flex items-baseline justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Assigned tasks ({m.tasks.length})
              </p>
            </div>

            {m.tasks.length === 0 ? (
              <p className="text-xs text-slate-500">No task history recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-200/80 rounded-lg border border-slate-200/80 bg-white">
                {m.tasks.map((t) => (
                  <div key={t.task_id} className="p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">
                          {t.title}
                          {t.deleted && <span className="ml-2 text-xs font-medium text-red-600">(deleted)</span>}
                          {t.reassigned_away && <span className="ml-2 text-xs font-medium text-slate-500">(reassigned)</span>}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">Created by {t.created_by_name}</p>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>

                    {/* Milestone timestamps */}
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span>
                        Assigned <span className="font-medium tabular-nums text-slate-700">{when(t.assigned_at)}</span>
                      </span>
                      {t.approved_at && (
                        <span>
                          Approved <span className="font-medium tabular-nums text-emerald-700">{when(t.approved_at)}</span>
                        </span>
                      )}
                      {t.finalized_at && (
                        <span>
                          Finalized <span className="font-medium tabular-nums text-teal-800">{when(t.finalized_at)}</span>
                        </span>
                      )}
                    </div>

                    {/* Revisions */}
                    {t.revisions.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2.5">
                        {t.revisions.map((r) => (
                          <li key={r.revision_number} className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                            <span className="text-slate-700">
                              <span className="font-semibold text-ink">Rev {r.revision_number}</span>
                              {r.decision && (
                                <span
                                  className={`ml-2 font-medium ${
                                    r.decision === 'approved' ? 'text-emerald-700' : 'text-amber-800'
                                  }`}
                                >
                                  {label(r.decision)}
                                </span>
                              )}
                              {r.feedback && <span className="ml-1.5 text-slate-500">— “{r.feedback}”</span>}
                            </span>
                            <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                              {when(r.submitted_at)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Chronological activity timeline */}
          {m.timeline.length > 0 && (
            <div>
              <div className="mb-2.5 flex items-baseline justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Activity timeline ({m.timeline.length})
                </p>
                {m.timeline.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllLog(!showAllLog)}
                    className="text-xs font-semibold text-teal-800 hover:underline"
                  >
                    {showAllLog ? 'Show fewer' : `Show all (${m.timeline.length})`}
                  </button>
                )}
              </div>

              <ol className="relative ml-1.5 space-y-2.5 border-l border-slate-200 pl-4">
                {(showAllLog ? m.timeline : m.timeline.slice(0, 6)).map((e, i) => {
                  const meta = ACTION_META[e.action] || { text: label(e.action), dot: 'bg-slate-400' }
                  return (
                    <li key={i} className="relative flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
                      <span
                        className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ring-2 ring-slate-50 ${meta.dot}`}
                        aria-hidden="true"
                      />
                      <span className="text-slate-600">
                        <span className="font-semibold text-ink">{e.actor_name}</span>{' '}
                        {meta.text}
                        {e.task_title && <span className="font-medium text-ink"> {e.task_title}</span>}
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{when(e.created_at)}</span>
                    </li>
                  )
                })}
              </ol>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

export default function Contributions({ url }) {
  const [records, setRecords] = useState(null)
  const [open, setOpen] = useState(null)
  const [error, setError] = useState('')
  const [overviewReady, setOverviewReady] = useState(prefersReducedMotion())

  useEffect(() => {
    setRecords(null)
    setError('')
    setOpen(null)
    setOverviewReady(prefersReducedMotion())
    api.get(url).then((r) => setRecords(r.data), (err) => setError(errorText(err)))
  }, [url])

  const shares = useMemo(() => {
    if (!records || records.length === 0) return { map: {}, hasActivity: false }
    let scores = records.map((m) => memberPoints(m.summary))
    let total = scores.reduce((a, b) => a + b, 0)
    if (total === 0) {
      scores = records.map((m) => m.summary.tasks_assigned || 0)
      total = scores.reduce((a, b) => a + b, 0)
    }
    if (total === 0) {
      return { map: Object.fromEntries(records.map((m) => [m.user_id, 0])), hasActivity: false }
    }
    const raw = scores.map((s) => (s / total) * 100)
    const floors = raw.map((v) => Math.floor(v))
    const remainder = 100 - floors.reduce((a, b) => a + b, 0)
    const order = raw.map((v, i) => ({ i, frac: v - floors[i] })).sort((a, b) => b.frac - a.frac)
    for (let k = 0; k < remainder; k++) floors[order[k].i] += 1
    const map = {}
    records.forEach((m, i) => { map[m.user_id] = floors[i] })
    return { map, hasActivity: true }
  }, [records])

  useEffect(() => {
    if (!records || prefersReducedMotion()) return
    const id = window.setTimeout(() => setOverviewReady(true), 60)
    return () => window.clearTimeout(id)
  }, [records])

  if (error) return <p role="alert" className="text-sm text-red-600">{error}</p>
  if (!records) return <p className="text-sm text-slate-500">Loading contributions...</p>

  return (
    <div className="space-y-5">
      {records.length > 1 && (
        <div className="border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs font-semibold text-ink">Share of group work</p>
            <span className="text-xs text-slate-500">
              {shares.hasActivity ? 'Weighted by finalized, approved, submitted & created tasks' : 'No activity recorded yet'}
            </span>
          </div>

          <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            {records.map((m, i) => {
              const pct = shares.map[m.user_id] || 0
              const series = SERIES[i % SERIES.length]
              return (
                <div
                  key={m.user_id}
                  title={`${m.full_name}: ${pct}%`}
                  className={`h-full ${series.fill}`}
                  style={{
                    width: overviewReady ? `${pct}%` : '0%',
                    transition: prefersReducedMotion()
                      ? 'none'
                      : `width 750ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 60}ms`,
                  }}
                />
              )
            })}
          </div>

          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
            {records.map((m, i) => {
              const pct = shares.map[m.user_id] || 0
              const series = SERIES[i % SERIES.length]
              return (
                <li key={m.user_id} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${series.dot}`} aria-hidden="true" />
                  <span className="font-medium text-ink">{m.full_name}</span>
                  <span className="tabular-nums text-slate-500">{pct}%</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <ul className="divide-y divide-slate-200/80">
        {records.map((m, i) => (
          <MemberRow
            key={m.user_id}
            m={m}
            percent={shares.map[m.user_id] || 0}
            series={SERIES[i % SERIES.length]}
            index={i}
            isOpen={open === m.user_id}
            onToggle={() => setOpen(open === m.user_id ? null : m.user_id)}
          />
        ))}
      </ul>
    </div>
  )
}
