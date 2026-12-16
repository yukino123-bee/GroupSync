import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AuthLayout from '../components/AuthLayout'
import Avatar from '../components/Avatar'
import Field from '../components/Field'
import GoogleButton from '../components/GoogleButton'
import { MailIcon, ShieldIcon } from '../components/icons'
import PasswordField from '../components/PasswordField'
import RoleToggle from '../components/RoleToggle'
import { errorText } from './errorText'

export default function Login() {
  const { user, login, googleLogin } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState('student')
  const [form, setForm] = useState({ email: '', password: '' })
  const [remember, setRemember] = useState(false)
  // set by the API client when a token expired mid-session
  const [error, setError] = useState(() => (sessionStorage.getItem('gs-expired') ? 'Your session expired. Please log in again.' : ''))
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    sessionStorage.removeItem('gs-expired')
    setBusy(true)
    try {
      await login(form, { remember, expectRole: role })
      navigate('/')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const google = async (credential) => {
    setError('')
    sessionStorage.removeItem('gs-expired')
    setBusy(true)
    try {
      await googleLogin({ credential, role }, { remember, expectRole: role })
      navigate('/')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <AuthLayout footer={<>No account yet? <Link to="/register" className="font-semibold text-teal-700 hover:underline">Create one</Link></>}>
      <div className="flex items-center gap-3">
        <span className="flex -space-x-2 [&>svg]:ring-2 [&>svg]:ring-white"><Avatar look={0} size={48} /><Avatar look={1} size={48} /><Avatar look={2} size={48} /></span>
        <div>
          <h1 className="text-2xl font-bold text-ink">Welcome back</h1>
          <p className="text-sm text-slate-500">See your tasks, revisions and feedback.</p>
        </div>
      </div>
      <form onSubmit={submit} className="mt-6 space-y-5">
        <RoleToggle value={role} onChange={setRole} />
        <GoogleButton onCredential={google} text="signin_with" disabled={busy} />
        <Field label="Email" type="email" required autoComplete="email" placeholder="name@example.com" icon={<MailIcon />} value={form.email} onChange={set('email')} />
        <PasswordField label="Password" required autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} />
        <div className="-mt-2 text-right"><Link to="/forgot-password" className="text-sm font-semibold text-teal-700 hover:underline">Forgot password?</Link></div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-teal-700" />
          Keep me logged in on this device
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-teal-700 py-3.5 text-lg font-semibold text-white shadow-md transition hover:bg-teal-800 disabled:opacity-60">
          {busy ? 'Logging in...' : 'Log in →'}
        </button>
      </form>
      <p className="mt-6 flex items-center justify-center gap-1.5 text-sm text-slate-500"><ShieldIcon /> Every edit you make is saved and timestamped</p>
    </AuthLayout>
  )
}
