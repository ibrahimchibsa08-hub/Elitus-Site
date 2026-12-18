import { useState } from 'react'
import { Megaphone, CalendarDays, Cake, BarChart3, Plus, Pin, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData, unwrap } from '../lib/useData'
import { Avatar } from './Profile'
import { Card, Button, Input, Modal, EmptyState } from '../components/ui'
import { Rows, LoadError } from '../components/Panel'

const TABS = [['announcements', 'Announcements', Megaphone], ['events', 'Events', CalendarDays], ['polls', 'Polls', BarChart3], ['birthdays', 'Birthdays', Cake]]
const fmt = (d) => new Date(d).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function ClassLife() {
  const { user, profile } = useAuth()
  const admin = profile.role === 'admin'
  const [tab, setTab] = useState('announcements'); const [creating, setCreating] = useState(false)
  const { data, loading, error, reload, setData } = useData(async () => {
    const [announcements, events, polls, people] = await Promise.all([
      supabase.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).then(unwrap),
      supabase.from('events').select('*, event_rsvps(user_id,status)').gte('starts_at', new Date(Date.now() - 864e5).toISOString()).order('starts_at').then(unwrap),
      supabase.from('posts').select('*, author:profiles!posts_author_id_fkey(full_name), poll_votes(user_id,option_idx)').eq('kind', 'poll').order('created_at', { ascending: false }).limit(20).then(unwrap),
      supabase.from('profiles').select('id,full_name,avatar_url,public_birthday').not('public_birthday', 'is', null).then(unwrap),
    ])
    return { announcements, events, polls, people }
  }, [])
  const canCreate = tab === 'polls' || (admin && tab !== 'birthdays')
  const add = (key, item) => setData(d => ({ ...d, [key]: [item, ...d[key]] }))

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Class Life</h1>
        {canCreate && <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />New</Button>}</div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">{TABS.map(([k, l, I]) => (
        <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium ${tab === k ? 'border-ink bg-ink text-bg' : 'border-line bg-surface'}`}><I className="h-4 w-4" />{l}</button>))}</div>
      {error ? <LoadError onRetry={reload} /> : loading ? <Card><Rows n={4} /></Card> : <>
        {tab === 'announcements' && (data.announcements.length ? data.announcements.map(a => (
          <Card key={a.id}><div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{a.pinned && <Pin className="mr-1.5 inline h-4 w-4" />}{a.title}</h2>
            {admin && <button onClick={async () => { await supabase.from('announcements').delete().eq('id', a.id); setData(d => ({ ...d, announcements: d.announcements.filter(x => x.id !== a.id) })) }} aria-label="Delete" className="text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>}</div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{a.body}</p><p className="mt-3 text-xs text-muted">{fmt(a.created_at)}</p></Card>))
          : <Card><EmptyState icon={Megaphone} title="No announcements" text="Class announcements will appear here." /></Card>)}
        {tab === 'events' && (data.events.length ? data.events.map(ev => <Event key={ev.id} ev={ev} me={user.id} setData={setData} />)
          : <Card><EmptyState icon={CalendarDays} title="No upcoming events" text="Events and hangouts will appear here." /></Card>)}
        {tab === 'polls' && (data.polls.length ? data.polls.map(p => <Poll key={p.id} p={p} me={user.id} setData={setData} />)
          : <Card><EmptyState icon={BarChart3} title="No polls yet" text="Ask the class something." action={<Button onClick={() => setCreating(true)}>Create a poll</Button>} /></Card>)}
        {tab === 'birthdays' && <Birthdays people={data.people} />}
      </>}
      <Create tab={tab} open={creating} onClose={() => setCreating(false)} userId={user.id} onDone={(k, item) => { add(k, item); setCreating(false) }} />
    </div>
  )
}

function Event({ ev, me, setData }) {
  const mine = ev.event_rsvps.find(r => r.user_id === me)?.status
  const going = ev.event_rsvps.filter(r => r.status === 'going').length
  async function rsvp(status) {
    setData(d => ({ ...d, events: d.events.map(x => x.id !== ev.id ? x : { ...x, event_rsvps: [...x.event_rsvps.filter(r => r.user_id !== me), { user_id: me, status }] }) }))
    await supabase.from('event_rsvps').upsert({ event_id: ev.id, user_id: me, status })
  }
  return (
    <Card>
      <h2 className="font-semibold">{ev.title}</h2>
      <p className="text-sm text-muted">{fmt(ev.starts_at)}{ev.location && ` · ${ev.location}`}</p>
      {ev.description && <p className="mt-2 text-sm">{ev.description}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">{[['going', 'Going'], ['maybe', 'Maybe'], ['not_going', 'Can’t go']].map(([s, l]) => (
        <button key={s} onClick={() => rsvp(s)} aria-pressed={mine === s} className={`h-9 rounded-full border px-4 text-xs font-semibold ${mine === s ? 'border-lime bg-lime text-[#202321]' : 'border-line'}`}>{l}</button>))}
        <span className="text-xs text-muted">{going} going{ev.capacity && ` of ${ev.capacity}`}</span></div>
    </Card>
  )
}

function Poll({ p, me, setData }) {
  const votes = p.poll_votes, total = votes.length, mine = votes.find(v => v.user_id === me)?.option_idx
  async function vote(i) {
    setData(d => ({ ...d, polls: d.polls.map(x => x.id !== p.id ? x : { ...x, poll_votes: [...x.poll_votes.filter(v => v.user_id !== me), { user_id: me, option_idx: i }] }) }))
    await supabase.from('poll_votes').upsert({ post_id: p.id, user_id: me, option_idx: i })
  }
  return (
    <Card>
      <p className="text-xs text-muted">{p.author?.full_name}</p><h2 className="mt-1 font-semibold">{p.body}</h2>
      <div className="mt-3 space-y-2">{(p.poll_options || []).map((o, i) => { const n = votes.filter(v => v.option_idx === i).length, pct = total ? Math.round(n / total * 100) : 0; return (
        <button key={i} onClick={() => vote(i)} aria-pressed={mine === i} className={`relative w-full overflow-hidden rounded-ctl border p-3 text-left text-sm ${mine === i ? 'border-ink' : 'border-line'}`}>
          {mine !== undefined && <span className="absolute inset-y-0 left-0 bg-lime/40" style={{ width: `${pct}%` }} />}
          <span className="relative flex justify-between font-medium"><span>{o}</span>{mine !== undefined && <span>{pct}%</span>}</span></button>) })}</div>
      <p className="mt-2 text-xs text-muted">{total} vote{total === 1 ? '' : 's'}</p>
    </Card>
  )
}

function Birthdays({ people }) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const next = (b) => { const [, m, d] = b.split('-').map(Number); const x = new Date(today.getFullYear(), m - 1, d); if (x < today) x.setFullYear(x.getFullYear() + 1); return x }
  const list = people.map(p => ({ ...p, next: next(p.public_birthday) })).sort((a, b) => a.next - b.next)
  if (!list.length) return <Card><EmptyState icon={Cake} title="No birthdays shared" text="Add your birthday in your profile to appear here." /></Card>
  return <Card className="py-2"><ul className="divide-y divide-line">{list.map(p => { const isToday = +p.next === +today; return (
    <li key={p.id} className="flex items-center gap-3 py-3"><Avatar profile={p} size={36} /><span className="flex-1 text-sm font-medium">{p.full_name}</span>
      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isToday ? 'bg-lime text-[#202321]' : 'text-muted'}`}>{isToday ? 'Today 🎉' : p.next.toLocaleDateString([], { day: 'numeric', month: 'short' })}</span></li>) })}</ul></Card>
}

function Create({ tab, open, onClose, userId, onDone }) {
  const [f, setF] = useState({ title: '', body: '', pinned: false, starts_at: '', location: '', capacity: '', options: ['', ''] })
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  async function submit(e) {
    e.preventDefault(); setErr('')
    let q
    if (tab === 'announcements') { if (!f.title.trim() || !f.body.trim()) return setErr('Add a title and message.'); q = supabase.from('announcements').insert({ title: f.title.trim(), body: f.body.trim(), pinned: f.pinned, author_id: userId }).select().single() }
    else if (tab === 'events') { if (!f.title.trim() || !f.starts_at) return setErr('Add a title and start time.'); q = supabase.from('events').insert({ title: f.title.trim(), description: f.body.trim() || null, location: f.location.trim() || null, starts_at: new Date(f.starts_at).toISOString(), capacity: Number(f.capacity) || null, created_by: userId }).select('*, event_rsvps(user_id,status)').single() }
    else { const opts = f.options.map(o => o.trim()).filter(Boolean); if (!f.body.trim() || opts.length < 2) return setErr('Add a question and at least two options.'); q = supabase.from('posts').insert({ kind: 'poll', body: f.body.trim(), poll_options: opts, author_id: userId }).select('*, author:profiles!posts_author_id_fkey(full_name), poll_votes(user_id,option_idx)').single() }
    setBusy(true); const { data, error } = await q; setBusy(false)
    if (error) return setErr('Couldn’t save. Try again.')
    setF({ title: '', body: '', pinned: false, starts_at: '', location: '', capacity: '', options: ['', ''] }); onDone(tab, data)
  }
  const area = 'w-full rounded-ctl border border-line bg-surface p-3 text-sm outline-none focus:border-ink'
  return (
    <Modal open={open} onClose={onClose} title={tab === 'events' ? 'New event' : tab === 'polls' ? 'New poll' : 'New announcement'}>
      <form onSubmit={submit} className="space-y-4">
        {tab !== 'polls' && <Input id="t" label="Title" value={f.title} onChange={set('title')} />}
        <label className="block space-y-1.5"><span className="text-sm font-medium">{tab === 'polls' ? 'Question' : tab === 'events' ? 'Details (optional)' : 'Message'}</span><textarea rows={3} value={f.body} onChange={set('body')} className={area} /></label>
        {tab === 'announcements' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.pinned} onChange={set('pinned')} className="h-4 w-4 accent-[#C7F000]" />Pin to top</label>}
        {tab === 'events' && <><Input id="s" type="datetime-local" label="Starts" value={f.starts_at} onChange={set('starts_at')} />
          <div className="grid grid-cols-2 gap-3"><Input id="l" label="Location" value={f.location} onChange={set('location')} /><Input id="c" type="number" min="1" label="Capacity" value={f.capacity} onChange={set('capacity')} /></div></>}
        {tab === 'polls' && <div className="space-y-2">{f.options.map((o, i) => (
          <input key={i} value={o} onChange={e => setF({ ...f, options: f.options.map((x, j) => j === i ? e.target.value : x) })} placeholder={`Option ${i + 1}`} aria-label={`Option ${i + 1}`} className={`${area} h-11`} />))}
          {f.options.length < 4 && <button type="button" onClick={() => setF({ ...f, options: [...f.options, ''] })} className="text-sm font-semibold underline">Add option</button>}</div>}
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        <Button type="submit" loading={busy} className="w-full">{tab === 'polls' ? 'Post poll' : tab === 'events' ? 'Create event' : 'Publish'}</Button>
      </form>
    </Modal>
  )
}
