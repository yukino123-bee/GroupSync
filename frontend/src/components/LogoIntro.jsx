import { useEffect, useState } from 'react'
import { LogoMark } from './Logo'

const SHOW_MS = 2600
const OUT_MS = 700

// Full-screen logo reveal, once per browser session. Click to skip.
export default function LogoIntro() {
  const [phase, setPhase] = useState(() => (sessionStorage.getItem('gs-intro') ? 'gone' : 'show'))

  useEffect(() => {
    if (phase === 'gone') return
    sessionStorage.setItem('gs-intro', '1')
    const t = setTimeout(() => setPhase(phase === 'show' ? 'out' : 'gone'), phase === 'show' ? SHOW_MS : OUT_MS)
    return () => clearTimeout(t)
  }, [phase])

  if (phase === 'gone') return null

  return (
    <div
      onClick={() => setPhase('out')}
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-teal-700 text-white ${phase === 'out' ? 'gs-intro-out' : ''}`}
    >
      <div className="relative flex items-center justify-center">
        <span className="gs-ring absolute h-32 w-32 rounded-full border-2 border-teal-300/70" />
        <span className="gs-ring absolute h-32 w-32 rounded-full border-2 border-teal-300/40 [animation-delay:1s]" />
        <span className="rounded-sm bg-white/10 p-3"><LogoMark size={128} animate /></span>
      </div>
      <p className="mt-6 flex text-4xl font-bold tracking-tight">
        {[...'GroupSync'].map((ch, i) => (
          <span key={i} className="gs-rise inline-block" style={{ animationDelay: `${0.9 + i * 0.06}s` }}>{ch}</span>
        ))}
      </p>
      <p className="gs-rise mt-2 text-sm text-white" style={{ animationDelay: '1.6s' }}>Every task. Every revision. Every contributor.</p>
    </div>
  )
}
