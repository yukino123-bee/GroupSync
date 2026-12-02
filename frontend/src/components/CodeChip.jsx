import { useState } from 'react'

// A copyable ID such as a Group ID or Class ID
export default function CodeChip({ label, code }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <span className="inline-flex items-center gap-2 rounded border border-dashed border-teal-700/50 bg-white py-1 pl-3 pr-1 text-sm text-slate-600">
      {label}
      <code className="font-mono text-base font-bold tracking-widest text-ink">{code}</code>
      <button onClick={copy} className="rounded-sm bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800">
        {copied ? 'Copied' : 'Copy'}
      </button>
    </span>
  )
}
