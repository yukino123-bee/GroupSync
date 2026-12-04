import { useState } from 'react'
import Eyebrow from './Eyebrow'

const greeting = (h) => (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening')

// Dashboard header: mobile renders the deep teal native-app banner; desktop keeps the editorial header
export default function Hero({ name, subtitle, workspace = 'Workspace', children }) {
  const first = name.split(/\s+/)[0]
  const [now] = useState(() => new Date())
  return (
    <>
      {/* Mobile hero banner matching mobile app StudentDashboardScreen / TeacherDashboardScreen */}
      <header className="rounded-[20px] bg-teal-800 p-4.5 text-white shadow-[0_4px_10px_rgba(19,78,74,0.16)] md:hidden">
        <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full bg-teal-300/15 px-2.5 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-300" aria-hidden="true" />
          <span className="text-[11px] font-bold tracking-wide text-teal-100">{workspace}</span>
        </div>
        <h1 className="font-display text-[23px] font-extrabold leading-tight tracking-tight text-white">
          Hello, {first}
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-teal-100">{subtitle}</p>
        {children && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {children}
          </div>
        )}
      </header>

      {/* Desktop editorial hero */}
      <header className="hidden flex-wrap items-end justify-between gap-6 border-b border-slate-200/80 pb-6 md:flex">
        <div className="max-w-xl">
          <Eyebrow>{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</Eyebrow>
          <p className="mt-2 font-display text-3xl font-extrabold leading-none text-ink sm:text-4xl lg:text-5xl">
            {greeting(now.getHours())},{' '}
            <span className="relative inline-block">
              {first}
              <svg className="absolute -bottom-2 left-0 w-full text-teal-400" viewBox="0 0 120 8" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden="true">
                <path d="M2 5c18-5 30 2 48-1s38-3 68 0" />
              </svg>
            </span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">{children}</div>
      </header>
    </>
  )
}
