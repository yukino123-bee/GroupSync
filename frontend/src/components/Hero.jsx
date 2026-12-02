import { useState } from 'react'
import Eyebrow from './Eyebrow'

const greeting = (h) => (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening')

// Dashboard header: date, greeting with hand-drawn underline under the name, one line of context, actions
export default function Hero({ name, subtitle, children }) {
  const first = name.split(/\s+/)[0]
  const [now] = useState(() => new Date())
  return (
    <header className="flex flex-wrap items-end justify-between gap-6 border-b border-slate-200/80 pb-6">
      <div className="max-w-xl">
        <Eyebrow>{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</Eyebrow>
        <h1 className="mt-2 text-3xl font-extrabold leading-none text-ink sm:text-4xl lg:text-5xl">
          {greeting(now.getHours())},{' '}
          <span className="relative inline-block">
            {first}
            <svg className="absolute -bottom-2 left-0 w-full text-teal-400" viewBox="0 0 120 8" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden="true">
              <path d="M2 5c18-5 30 2 48-1s38-3 68 0" />
            </svg>
          </span>
        </h1>
        <p className="mt-3 text-sm text-slate-600 sm:text-base leading-relaxed">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </header>
  )
}
