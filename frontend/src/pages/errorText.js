// FastAPI returns detail as a string, or a list of validation errors
export function errorText(err) {
  const d = err.response?.data?.detail
  if (typeof d === 'string') return d
  if (Array.isArray(d)) return d.map((e) => e.msg.replace('Value error, ', '')).join('. ')
  if (err.response?.status >= 500) return 'Server error. Please try again in a moment.'
  if (err.code === 'ECONNABORTED') return 'Request timed out. The server may be waking up — please try again.'
  return 'Could not reach the server'
}
