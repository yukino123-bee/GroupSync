// FastAPI returns detail as a string, or a list of validation errors
export function errorText(err) {
  const d = err.response?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.map((e) => e.msg.replace('Value error, ', '')).join('. ')
  return 'Could not reach the server'
}
