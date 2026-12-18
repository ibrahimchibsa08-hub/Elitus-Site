export function Mark({ size = 32, animated = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={animated ? 'mark-anim' : ''}>
      <rect width="64" height="64" rx="16" className="fill-ink dark:fill-surface" />
      <rect x="16" y="15" width="32" height="8" rx="4" fill="#C7F000" />
      <rect x="16" y="28" width="22" height="8" rx="4" fill="#C7F000" />
      <rect x="16" y="41" width="32" height="8" rx="4" fill="#C7F000" />
    </svg>
  )
}
export function Logo({ size = 32 }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={size} />
      <span className="font-extrabold tracking-[0.08em] text-ink" style={{ fontSize: size * 0.56 }}>ELITUS</span>
    </span>
  )
}
