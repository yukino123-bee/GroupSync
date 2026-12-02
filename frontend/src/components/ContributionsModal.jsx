import { useEffect, useRef } from 'react'
import UserAvatar from './UserAvatar'
import Contributions from '../pages/Contributions'

export default function ContributionsModal({ group, url, onClose }) {
  const ref = useRef(null)
  const open = Boolean(group && url)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="contrib-modal-title"
      className="m-auto w-[min(46rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-900/45"
    >
      {open && (
        <div className="flex max-h-[calc(100vh-3rem)] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar name={group.name} size={40} />
              <div className="min-w-0">
                <h2 id="contrib-modal-title" className="truncate font-display text-lg font-extrabold text-ink">
                  {group.name}
                </h2>
                {group.project_title && (
                  <p className="truncate text-xs text-slate-500">{group.project_title}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close contributions"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-ink"
            >
              Close
            </button>
          </div>

          <div className="overflow-y-auto p-5 sm:p-6">
            <Contributions url={url} />
          </div>
        </div>
      )}
    </dialog>
  )
}
