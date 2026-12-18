import { Loader2 } from 'lucide-react'
const variants = {
  primary: 'bg-lime text-[#202321] hover:brightness-95',
  dark: 'bg-ink text-bg hover:opacity-90',
  ghost: 'bg-transparent text-ink hover:bg-line/60',
  outline: 'border border-line bg-surface text-ink hover:bg-line/40',
}
export function Button({ variant = 'primary', loading, className = '', children, ...p }) {
  return (
    <button {...p} disabled={loading || p.disabled}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-ctl px-5 text-sm font-semibold transition disabled:opacity-50 ${variants[variant]} ${className}`}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}{children}
    </button>
  )
}
export const Card = ({ className = '', ...p }) => <div {...p} className={`rounded-card border border-line bg-surface p-5 ${className}`} />
export function Input({ label, error, id, className = '', ...p }) {
  return (
    <label htmlFor={id} className="block space-y-1.5">
      {label && <span className="text-sm font-medium">{label}</span>}
      <input id={id} {...p} aria-invalid={!!error}
        className={`h-11 w-full rounded-ctl border bg-surface px-3.5 text-sm outline-none placeholder:text-muted focus:border-ink ${error ? 'border-danger' : 'border-line'} ${className}`} />
      {error && <span className="text-xs text-danger">{error}</span>}
    </label>
  )
}
export const Skeleton = ({ className = '' }) => <div className={`skeleton ${className}`} />
export const Spinner = () => <Loader2 className="h-5 w-5 animate-spin text-muted" aria-label="Loading" />
export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && <div className="mb-4 grid h-12 w-12 place-items-center rounded-card bg-lime/25"><Icon className="h-5 w-5" /></div>}
      <h3 className="font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
export function Modal({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-card bg-surface p-5 sm:max-w-lg sm:rounded-card" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }} onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-ctl text-xl text-muted hover:bg-line/60">×</button></div>
        {children}
      </div>
    </div>
  )
}
export const Select = ({ label, id, children, ...p }) => (
  <label htmlFor={id} className="block space-y-1.5"><span className="text-sm font-medium">{label}</span>
    <select id={id} {...p} className="h-11 w-full rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink">{children}</select></label>)
