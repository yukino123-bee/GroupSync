import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <main className="p-8 text-center">
      <h1 className="text-2xl font-semibold text-slate-800">Page not found</h1>
      <Link to="/" className="mt-2 inline-block text-teal-700 hover:underline">Go to your dashboard</Link>
    </main>
  )
}
