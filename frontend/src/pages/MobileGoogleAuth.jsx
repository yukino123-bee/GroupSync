import { useState } from 'react'
import GoogleButton from '../components/GoogleButton'
import Logo from '../components/Logo'

const MOBILE_CALLBACK = 'groupsync://auth'

export default function MobileGoogleAuth() {
  const [redirectUrl, setRedirectUrl] = useState('')
  const [error, setError] = useState('')

  const handleCredential = (credential) => {
    if (!credential) {
      setError('Google sign-in did not return a credential. Please try again.')
      return
    }
    const target = `${MOBILE_CALLBACK}?credential=${encodeURIComponent(credential)}`
    setRedirectUrl(target)
    window.location.href = target
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center text-xl font-bold text-slate-900">Sign in with Google</h1>
        <p className="mt-1.5 text-center text-sm text-slate-500">
          Choose your Google account to return to the GroupSync mobile app.
        </p>

        <div className="mt-6">
          {redirectUrl ? (
            <div className="space-y-4 text-center">
              <p className="text-sm font-medium text-teal-700">Returning to GroupSync...</p>
              <a
                href={redirectUrl}
                className="inline-block w-full rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Open GroupSync App
              </a>
            </div>
          ) : (
            <GoogleButton onCredential={handleCredential} text="continue_with" showDivider={false} />
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-center text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
