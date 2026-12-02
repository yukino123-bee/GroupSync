export const colors = {
  teal: '#0F766E',
  tealDark: '#115E59',
  tealDeep: '#134E4A',
  tealSoft: '#F0FDFA',
  tealLight: '#CCFBF1',
  tealMint: '#5EEAD4',
  sheet: '#CDEEE7',
  panel: '#E7F2EF',
  ink: '#0F172A',
  text: '#1E293B',
  muted: '#475569',
  input: '#64748B',
  line: '#E2E8F0',
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  success: '#059669',
  successSoft: '#ECFDF5',
  info: '#2563EB',
  infoSoft: '#EFF6FF',
}

export const statusColors: Record<string, { bg: string; text: string }> = {
  pending: { bg: '#FEF3C7', text: '#92400E' },
  submitted: { bg: '#DBEAFE', text: '#1E40AF' },
  under_review: { bg: '#E0E7FF', text: '#3730A3' },
  revision_required: { bg: '#FEE2E2', text: '#991B1B' },
  needs_revision: { bg: '#FEE2E2', text: '#991B1B' },
  approved: { bg: '#D1FAE5', text: '#065F46' },
  finalized: { bg: '#CCFBF1', text: '#115E59' },
  rejected: { bg: '#FEE2E2', text: '#991B1B' },
  high: { bg: '#FEE2E2', text: '#991B1B' },
  medium: { bg: '#FEF3C7', text: '#92400E' },
  low: { bg: '#E2E8F0', text: '#334155' },
}

export function errorText(err: unknown, fallback = 'Something went wrong'): string {
  const anyErr = err as any
  const detail = anyErr?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg
  if (anyErr?.message) return anyErr.message
  return fallback
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
