import { Mark } from './Logo'
export default function SplashLoader() {
  return (
    <div className="grid h-full place-items-center bg-bg" role="status">
      <div className="flex flex-col items-center">
        <Mark size={64} animated />
        <p className="mt-5 text-lg font-extrabold tracking-[0.08em]">ELITUS</p>
        <p className="mt-1 text-sm text-muted">Preparing your academic space…</p>
      </div>
    </div>
  )
}
