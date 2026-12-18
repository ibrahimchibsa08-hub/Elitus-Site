import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData, unwrap } from '../lib/useData'
import { Card, Button, EmptyState } from '../components/ui'
import { Rows, LoadError } from '../components/Panel'
export default function Notifications() {
  const { user } = useAuth()
  const { data, loading, error, reload, setData } = useData(() =>
    supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50).then(unwrap), [])
  const unread = data?.filter(n => !n.read_at).length || 0
  async function readAll() {
    const now = new Date().toISOString()
    setData(d => d.map(n => ({ ...n, read_at: n.read_at || now })))
    await supabase.from('notifications').update({ read_at: now }).eq('user_id', user.id).is('read_at', null)
  }
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notifications</h1>
        {unread > 0 && <Button variant="outline" className="h-9 text-xs" onClick={readAll}>Mark all as read</Button>}
      </div>
      {error ? <LoadError onRetry={reload} /> : <Card className="p-2">
        {loading ? <div className="p-3"><Rows n={4} /></div> : data.length ? <ul className="divide-y divide-line">{data.map(n => {
          const body = <><p className={`text-sm ${n.read_at ? '' : 'font-semibold'}`}>{n.title}</p>{n.body && <p className="text-sm text-muted">{n.body}</p>}
            <p className="mt-1 text-xs text-muted">{new Date(n.created_at).toLocaleString()}</p></>
          return <li key={n.id} className="flex gap-3 p-3">{!n.read_at && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-lime" />}
            <div className="min-w-0">{n.link ? <Link to={n.link}>{body}</Link> : body}</div></li>
        })}</ul> : <EmptyState icon={Bell} title="No notifications" text="Replies, approvals and class updates will show up here." />}
      </Card>}
    </div>
  )
}
