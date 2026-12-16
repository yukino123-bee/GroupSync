import { useEffect, useRef, useState } from 'react'

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

let scriptPromise
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SCRIPT_SRC
    s.async = true
    s.onload = resolve
    s.onerror = () => {
      scriptPromise = undefined
      reject(new Error('Could not load Google sign-in'))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

// The latest callback lives in a ref, so Google's one-time initialize always calls fresh state
export default function GoogleButton({ onCredential, text = 'continue_with', disabled = false, showDivider = true }) {
  const holder = useRef(null)
  const callback = useRef(onCredential)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    callback.current = onCredential
  }, [onCredential])

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false
    loadGoogleScript()
      .then(() => {
        if (cancelled || !holder.current) return
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (res) => res.credential && callback.current(res.credential),
          ux_mode: 'popup',
        })
        window.google.accounts.id.renderButton(holder.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text,
          width: Math.min(holder.current.offsetWidth || 360, 400),
        })
      })
      .catch(() => !cancelled && setFailed(true))
    return () => { cancelled = true }
  }, [text])

  if (!CLIENT_ID) return null

  return (
    <div className="space-y-5">
      <div className={`flex min-h-11 justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`} aria-busy={disabled}>
        {failed
          ? <p className="text-sm text-slate-500">Google sign-in couldn't load. Check your connection or use email.</p>
          : <div ref={holder} className="w-full flex justify-center" />}
      </div>
      {showDivider && (
        <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />or use email<span className="h-px flex-1 bg-slate-200" />
        </div>
      )}
    </div>
  )
}
