// Shared loading / error line for pages that fetch
export default function PageState({ data, error }) {
  if (error) return <p role="alert" className="text-sm text-red-600">{error}</p>
  if (!data) return <p className="text-sm text-slate-500">Loading...</p>
  return null
}
