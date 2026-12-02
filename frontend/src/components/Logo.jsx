// A sheet with a paperclip. `app` = white sheet on a solid teal tile (app icon / favicon);
// default = sheet on the soft mint tile. With `animate` the clip draws itself.
const CLIP = 'M40 7v22a6.5 6.5 0 0 1-13 0V16a4.5 4.5 0 0 1 9 0v13'

export function LogoMark({ size = 40, app = false, animate = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="GroupSync logo" className={`gs-logo ${animate ? 'gs-pop' : ''}`}>
      <rect width="64" height="64" rx="18" fill={app ? '#0f766e' : '#cdeee7'} />
      <rect x="13" y="13" width="38" height="44" rx="7" fill="#fff" />
      <rect x="20" y="42" width="24" height="3.5" rx="1.75" fill="#5eead4" />
      <rect x="20" y="49" width="15" height="3.5" rx="1.75" fill="#99f6e4" />
      <path
        d={CLIP}
        pathLength="1"
        fill="none"
        stroke={app ? '#0f172a' : '#0f766e'}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`gs-clip ${animate ? 'gs-draw' : ''}`}
      />
    </svg>
  )
}

export default function Logo({ size = 44, className = '' }) {
  return (
    <span className={`group inline-flex items-center gap-3 ${className}`}>
      <LogoMark size={size} />
      <span className="font-extrabold tracking-tight text-ink" style={{ fontSize: size * 0.6 }}>GroupSync</span>
    </span>
  )
}
