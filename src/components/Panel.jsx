import { Card, Skeleton, Button } from './ui'
export function Panel({ title, icon: Icon, action, children, className = '' }) {
  return (
    <Card className={`flex flex-col ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">{Icon && <Icon className="h-4 w-4 text-muted" />}{title}</h2>{action}
      </div>
      {children}
    </Card>
  )
}
export const Muted = ({ children }) => <p className="py-5 text-center text-sm text-muted">{children}</p>
export const Rows = ({ n = 3 }) => <div className="space-y-2.5">{Array.from({ length: n }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
export const LoadError = ({ onRetry }) => (
  <Card className="text-center"><p className="text-sm">Couldn’t load this. Check your connection.</p><Button variant="outline" className="mt-3" onClick={onRetry}>Try again</Button></Card>)
