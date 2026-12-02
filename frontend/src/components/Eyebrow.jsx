export default function Eyebrow({ children, className = '' }) {
  return <p className={`text-xs font-bold uppercase tracking-[0.14em] text-teal-700 ${className}`}>{children}</p>
}
