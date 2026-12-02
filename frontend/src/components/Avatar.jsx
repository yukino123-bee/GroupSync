// Flat illustrated people for the sign-in screens. `look` picks a person, so the same index is always the same face.
// back = hair behind the head, front = fringe over the forehead.
const HAIR = {
  long: {
    back: 'M17 34c-3-17 4-27 15-27s18 10 15 27c-.5 7 1 12 3 16H14c2-4 3-9 3-16z',
    front: 'M19.5 27c.5-9 5.5-13.5 12.5-13.5S44.5 18 44.5 27c-3-4.5-7-6.5-12.5-6.5S22.5 22.5 19.5 27z',
  },
  short: {
    back: '',
    front: 'M19 27c-1-11 5-17 13-17s14 6 13 17c-1.5-4-3-6-6-7-3 2.5-9 3.5-14 2.5-3 1-5 3-6 4.5z',
  },
  bun: {
    back: 'M32 3.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
    front: 'M19.5 28c-1-10 5-16 12.5-16S45.5 18 44.5 28c-2-4.5-6-7-12.5-7s-10.5 2.5-12.5 7z',
  },
  curly: {
    back: 'M14 28a6 6 0 0 1 4-9 7 7 0 0 1 8-8 7 7 0 0 1 12 0 7 7 0 0 1 8 8 6 6 0 0 1 4 9c0 4-1 7-3 9H17c-2-2-3-5-3-9z',
    front: '',
  },
  bob: {
    back: 'M16 40c-3-6-3-14 0-21 3-8 9-12 16-12s13 4 16 12c3 7 3 15 0 21z',
    front: 'M19 27c1-8 6-12.5 13-12.5S44 19 45 27c-4-3-8-5-13-5s-9 2-13 5z',
  },
}

const LOOKS = [
  { bg: '#fde8d3', skin: '#f6cfae', shade: '#e8b690', hair: 'long', color: '#4a2f23', shirt: '#0f766e' },
  { bg: '#cfe6fb', skin: '#e3b48f', shade: '#cf9a74', hair: 'short', color: '#1f2937', shirt: '#1e3a8a', glasses: true },
  { bg: '#ead9f7', skin: '#f6cfae', shade: '#e8b690', hair: 'bun', color: '#9a3412', shirt: '#c2410c' },
  { bg: '#d9f2e3', skin: '#a9714b', shade: '#8d5a3a', hair: 'curly', color: '#1c1917', shirt: '#7c3aed' },
  { bg: '#fdf1c7', skin: '#f6cfae', shade: '#e8b690', hair: 'short', color: '#d6a336', shirt: '#15803d' },
  { bg: '#fbd5e0', skin: '#d9a47d', shade: '#c28b64', hair: 'bob', color: '#18181b', shirt: '#be185d' },
]

export default function Avatar({ look = 0, size = 36 }) {
  const c = LOOKS[look % LOOKS.length]
  const h = HAIR[c.hair]
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0 rounded-full">
      <rect width="64" height="64" fill={c.bg} />
      {h.back && <path d={h.back} fill={c.color} />}
      {/* shoulders, neck and collar */}
      <path d="M6 64c0-13 10-19 26-19s26 6 26 19z" fill={c.shirt} />
      <rect x="27" y="36" width="10" height="12" rx="4" fill={c.shade} />
      <path d="M25.5 45.5 32 53l6.5-7.5c-2 1.5-4 2.2-6.5 2.2s-4.5-.7-6.5-2.2z" fill={c.skin} />
      {/* head */}
      <circle cx="19.5" cy="30" r="2.8" fill={c.skin} />
      <circle cx="44.5" cy="30" r="2.8" fill={c.skin} />
      <ellipse cx="32" cy="28.5" rx="12.5" ry="14.5" fill={c.skin} />
      {h.front && <path d={h.front} fill={c.color} />}
      {/* face */}
      <path d="M24.5 24.8q2.5-1.5 5 0M34.5 24.8q2.5-1.5 5 0" stroke={c.color} strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <ellipse cx="27.5" cy="29.5" rx="1.5" ry="1.8" fill="#1f2937" />
      <ellipse cx="36.5" cy="29.5" rx="1.5" ry="1.8" fill="#1f2937" />
      <circle cx="28" cy="28.8" r=".5" fill="#fff" />
      <circle cx="37" cy="28.8" r=".5" fill="#fff" />
      {c.glasses && (
        <g fill="none" stroke="#1f2937" strokeWidth="1.2">
          <circle cx="27.5" cy="29.5" r="4.2" />
          <circle cx="36.5" cy="29.5" r="4.2" />
          <path d="M31.7 29.5h.6" />
        </g>
      )}
      <path d="M32 31.5v3.2l-1.3.8" stroke={c.shade} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M28.5 37.5q3.5 3 7 0" stroke="#9a3b3b" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <circle cx="23.5" cy="34" r="2.2" fill="#f87171" opacity=".22" />
      <circle cx="40.5" cy="34" r="2.2" fill="#f87171" opacity=".22" />
    </svg>
  )
}
