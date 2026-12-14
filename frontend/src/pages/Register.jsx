import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import AuthLayout from '../components/AuthLayout'
import Field from '../components/Field'
import GoogleButton from '../components/GoogleButton'
import { MailIcon, ShieldIcon, UserIcon } from '../components/icons'
import PasswordField from '../components/PasswordField'
import RoleToggle from '../components/RoleToggle'
import { errorText } from './errorText'

export default function Register() {
  const { user, register, googleLogin } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', confirm_password: '', role: 'student',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(form)
      navigate('/')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const google = async (credential) => {
    setError('')
    setBusy(true)
    try {
      await googleLogin({ credential, role: form.role })
      navigate('/')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  return (
    <AuthLayout footer={<>Already have an account? <Link to="/login" className="font-semibold text-teal-700 hover:underline">Log in</Link></>}>
      <h1 className="text-2xl font-bold text-ink">Create your account</h1>
      <p className="text-sm text-slate-500">Start organizing your group projects.</p>
      <form onSubmit={submit} className="mt-6 space-y-5">
        <RoleToggle value={form.role} onChange={(role) => setForm({ ...form, role })} />
        <GoogleButton onCredential={google} text="signup_with" disabled={busy} />
        <Field label="Full name" required autoComplete="name" icon={<UserIcon />} value={form.full_name} onChange={set('full_name')} />
        <Field label="Email" type="email" required autoComplete="email" placeholder="name@example.com" icon={<MailIcon />} value={form.email} onChange={set('email')} />
        <PasswordField label="Password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={set('password')} />
        <PasswordField label="Confirm password" required autoComplete="new-password" value={form.confirm_password} onChange={set('confirm_password')} />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-teal-700 py-3.5 text-lg font-semibold text-white shadow-md transition hover:bg-teal-800 disabled:opacity-60">
          {busy ? 'Creating account...' : 'Create account →'}
        </button>
      </form>
      <p className="mt-6 flex items-center justify-center gap-1.5 text-sm text-slate-500"><ShieldIcon /> Every edit you make is saved and timestamped</p>
    </AuthLayout>
  )
}
