import { useEffect, useRef, useState } from 'react'
import api, { setToken } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { errorText } from '../pages/errorText'
import Eyebrow from './Eyebrow'
import Field from './Field'
import PasswordField from './PasswordField'
import UserAvatar from './UserAvatar'
import { LogoutIcon, UserIcon } from './icons'

const EMPTY_PW = { current_password: '', new_password: '', confirm_password: '' }

// Your profile as a dialog, not a page. Native <dialog> gives focus trapping, Esc to close and an inert background.
export default function ProfileModal({ open, onClose }) {
  const { user, setUser, logout } = useAuth()
  const ref = useRef(null)
  const [tab, setTab] = useState('profile')
  const [name, setName] = useState(user.full_name)
  const [pw, setPw] = useState(EMPTY_PW)
  const [msg, setMsg] = useState({})
  const [busy, setBusy] = useState('')
  const say = (k, text, ok = false) => setMsg((m) => ({ ...m, [k]: text && { text, ok } }))

  useEffect(() => {
    const d = ref.current
    if (open && !d.open) {
      setTab('profile')
      setName(user.full_name)
      setPw(EMPTY_PW)
      setMsg({})
      setBusy('')
      d.showModal()
    }
    if (!open && d.open) d.close()
  }, [open, user.full_name])

  const saveProfile = async (e) => {
    e.preventDefault()
    if (busy) return
    say('profile', '')
    setBusy('profile')
    try {
      setUser((await api.patch('/auth/me', { full_name: name.trim() })).data)
      say('profile', 'Profile name updated.', true)
    } catch (err) {
      say('profile', errorText(err))
    } finally {
      setBusy('')
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    if (busy) return
    say('password', '')
    setBusy('password')
    try {
      const { data } = await api.post('/auth/change-password', pw)
      if (data?.access_token) setToken(data.access_token, Boolean(localStorage.getItem('token')))
      setPw(EMPTY_PW)
      say('password', 'Password updated. Other sessions have been signed out.', true)
    } catch (err) {
      say('password', errorText(err))
    } finally {
      setBusy('')
    }
  }

  const set = (k) => (e) => setPw({ ...pw, [k]: e.target.value })
  const unchanged = name.trim() === user.full_name.trim()
  const note = (m) =>
    m && (
      <p
        role="status"
        className={`rounded-lg border px-3 py-2 text-xs font-medium ${
          m.ok
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-red-200 bg-red-50 text-red-700'
        }`}
      >
        {m.text}
      </p>
    )

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="profile-title"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-900/45"
    >
      <div className="flex max-h-[calc(100vh-2rem)] flex-col sm:max-h-[calc(100vh-3rem)]">
        {/* Identity header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <UserAvatar name={user.full_name} size={52} />
            <div className="min-w-0">
              <Eyebrow>{user.role}</Eyebrow>
              <h2 id="profile-title" className="truncate font-display text-lg font-extrabold text-ink sm:text-xl">
                {user.full_name}
              </h2>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-ink"
          >
            Close
          </button>
        </div>

        {/* Section tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50/60 px-4 sm:px-6" role="tablist" aria-label="Account settings">
          {[
            ['profile', 'Profile'],
            ['password', 'Password'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-1 py-3 mr-6 text-sm font-semibold transition ${
                tab === id
                  ? 'border-teal-700 text-ink'
                  : 'border-transparent text-slate-500 hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Active form */}
        <div className="overflow-y-auto p-4 sm:p-6">
          {tab === 'profile' ? (
            <form onSubmit={saveProfile} className="space-y-4">
              <Field
                label="Full name"
                icon={<UserIcon />}
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs">
                <div>
                  <dt className="text-slate-500">Email</dt>
                  <dd className="mt-0.5 truncate font-medium text-ink">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Account role</dt>
                  <dd className="mt-0.5 font-medium capitalize text-ink">{user.role}</dd>
                </div>
              </dl>

              {note(msg.profile)}

              <div className="flex justify-end pt-1">
                <button
                  disabled={unchanged || busy === 'profile'}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy === 'profile' ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={savePassword} className="space-y-4">
              <PasswordField
                label="Current password"
                autoComplete="current-password"
                required
                value={pw.current_password}
                onChange={set('current_password')}
              />
              <PasswordField
                label="New password"
                autoComplete="new-password"
                required
                minLength={8}
                value={pw.new_password}
                onChange={set('new_password')}
              />
              <PasswordField
                label="Confirm new password"
                autoComplete="new-password"
                required
                value={pw.confirm_password}
                onChange={set('confirm_password')}
              />

              <p className="text-xs text-slate-500">
                Use at least 8 characters. Changing your password signs out other active sessions.
              </p>

              {note(msg.password)}

              <div className="flex justify-end pt-1">
                <button
                  disabled={busy === 'password'}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  {busy === 'password' ? 'Updating...' : 'Update password'}
                </button>
              </div>
            </form>
          )}

          {/* Sign Out footer matching mobile ProfileScreen */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                onClose()
                logout()
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 py-2.5 text-sm font-bold text-red-700 transition hover:border-red-300 hover:bg-red-100/80 hover:text-red-800"
            >
              <LogoutIcon />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
