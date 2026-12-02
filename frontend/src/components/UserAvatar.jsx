const TONES = ['bg-teal-700', 'bg-sky-700', 'bg-violet-700', 'bg-amber-700', 'bg-rose-700']

// Initials badge; the color is picked from the name so it stays the same between visits
export default function UserAvatar({ name, size = 40 }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  const tone = TONES[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length]
  return (
    <span aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${tone}`}>{initials}</span>
  )
}
