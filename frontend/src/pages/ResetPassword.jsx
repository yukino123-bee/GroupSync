import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'
import api from '../api/client'

export default function ResetPassword() {
  const [params] = useSearchParams(); const navigate = useNavigate()
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => { e.preventDefault(); setBusy(true); setError(''); try { await api.post('/auth/reset-password', { token: params.get('token') || '', password, confirm_password: confirm }); navigate('/login', { state: { message: 'Password reset successfully. Please log in.' } }) } catch (err) { setError(err.response?.data?.detail || 'This reset link is invalid or expired.') } finally { setBusy(false) } }
  return <AuthLayout footer={<Link to="/login" className="font-semibold text-teal-700 hover:underline">Back to login</Link>}><h1 className="text-2xl font-bold text-ink">Set a new password</h1><form onSubmit={submit} className="mt-6 space-y-5"><PasswordField label="New password" required value={password} onChange={e => setPassword(e.target.value)} /><PasswordField label="Confirm password" required value={confirm} onChange={e => setConfirm(e.target.value)} />{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<button disabled={busy} className="w-full rounded-xl bg-teal-700 py-3.5 text-lg font-semibold text-white disabled:opacity-60">{busy ? 'Saving...' : 'Reset password'}</button></form></AuthLayout>
}
