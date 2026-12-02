const styles = {
  pending: 'bg-slate-100 text-slate-700',
  submitted: 'bg-blue-100 text-blue-700',
  under_review: 'bg-amber-100 text-amber-700',
  revision_required: 'bg-orange-100 text-orange-700',
  approved: 'bg-green-100 text-green-700',
  finalized: 'bg-emerald-200 text-emerald-900',
  pending_evaluation: 'bg-amber-100 text-amber-700',
  needs_revision: 'bg-orange-100 text-orange-700',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`rounded-sm px-2 py-0.5 text-xs capitalize ${styles[status] || styles.pending}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}
