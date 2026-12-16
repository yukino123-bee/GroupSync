import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import api from '../api/client'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try { const { data } = await api.post('/auth/forgot-password', { email }); setMessage(data.message) }
    catch (err) { setError(err.response?.data?.detail || 'Could not send the reset email.') }
    finally { setBusy(false) }
  }
  return <AuthLayout footer={<Link to="/login" className="font-semibold text-teal-700 hover:underline">Back to login</Link>}>
    <h1 className="text-2xl font-bold text-ink">Forgot password?</h1><p className="mt-2 text-sm text-slate-500">Enter your email and we’ll send you a reset link.</p>
    <form onSubmit={submit} className="mt-6 space-y-5"><Field label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
      {message && <p className="text-sm text-green-700">{message}</p>}{error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-teal-700 py-3.5 text-lg font-semibold text-white disabled:opacity-60">{busy ? 'Sending...' : 'Send reset link'}</button>
    </form></AuthLayout>
}
