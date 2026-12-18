import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Circle, Plus, Trash2, Play, Pause, RotateCcw, Bell, Timer } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { insertOrQueue } from '../lib/queue'
import { useData, unwrap, localDate } from '../lib/useData'
import { Card, Button, Input } from '../components/ui'
import { Panel, Muted, Rows, LoadError } from '../components/Panel'

const monday = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x }
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export default function StudySpace() {
  const { user } = useAuth()
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(monday(), i)), [])
  const [day, setDay] = useState(localDate())
  const { data, loading, error, reload, setData } = useData(async () => {
    const start = week[0].toISOString(), end = addDays(week[0], 7).toISOString()
    const [tasks, reminders, focus] = await Promise.all([
      supabase.from('study_tasks').select('*').gte('due_at', start).lt('due_at', end).order('due_at').then(unwrap),
      supabase.from('reminders').select('*').gte('remind_at', new Date().toISOString()).order('remind_at').limit(10).then(unwrap),
      supabase.from('focus_sessions').select('minutes').gte('started_at', start).then(unwrap),
    ])
    return { tasks, reminders, focus }
  }, [])
  const dayTasks = (data?.tasks || []).filter(t => localDate(new Date(t.due_at)) === day)
  const done = data?.tasks.filter(t => t.done_at).length || 0
  const mins = data?.focus.reduce((a, f) => a + f.minutes, 0) || 0

  async function toggle(t) {
    const done_at = t.done_at ? null : new Date().toISOString()
    setData(d => ({ ...d, tasks: d.tasks.map(x => x.id === t.id ? { ...x, done_at } : x) }))
    const { error: e } = await supabase.from('study_tasks').update({ done_at }).eq('id', t.id); if (e) reload()
  }
  async function delTask(id) { setData(d => ({ ...d, tasks: d.tasks.filter(x => x.id !== id) })); await supabase.from('study_tasks').delete().eq('id', id) }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-2xl font-bold">Study Space</h1>
      <div className="grid grid-cols-7 gap-1.5">{week.map(d => { const iso = localDate(d); return (
        <button key={iso} onClick={() => setDay(iso)} aria-pressed={day === iso} className={`rounded-ctl border py-2 text-center ${day === iso ? 'border-lime bg-lime text-[#202321]' : 'border-line bg-surface'}`}>
          <span className="block text-[11px]">{d.toLocaleDateString(undefined, { weekday: 'short' })}</span><span className="text-lg font-bold">{d.getDate()}</span></button>) })}</div>
      {error ? <LoadError onRetry={reload} /> : <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Panel title="Tasks for the day">
            <AddTask day={day} userId={user.id} onAdd={t => setData(d => ({ ...d, tasks: [...d.tasks, t].sort((a, b) => a.due_at.localeCompare(b.due_at)) }))} />
            {loading ? <Rows /> : dayTasks.length ? <ul className="divide-y divide-line">{dayTasks.map(t => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <button onClick={() => toggle(t)} aria-label={t.done_at ? 'Mark not done' : 'Mark done'}>{t.done_at ? <CheckCircle2 className="h-5 w-5 fill-lime text-[#202321]" /> : <Circle className="h-5 w-5 text-muted" />}</button>
                <div className="min-w-0 flex-1"><p className={`truncate text-sm font-medium ${t.done_at ? 'text-muted line-through' : ''}`}>{t.title}</p>
                  <p className="text-xs text-muted">{new Date(t.due_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{t.duration_min && ` · ${t.duration_min} min`}</p></div>
                <button onClick={() => delTask(t.id)} aria-label="Delete task" className="p-1.5 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>
              </li>))}</ul> : <Muted>Nothing planned for this day.</Muted>}
          </Panel>
          <Reminders userId={user.id} list={data?.reminders} loading={loading} setData={setData} />
        </div>
        <div className="space-y-4">
          <Pomodoro userId={user.id} onSession={m => setData(d => ({ ...d, focus: [...d.focus, { minutes: m }] }))} />
          <Panel title="This week">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-ctl bg-bg p-3"><p className="text-2xl font-extrabold">{done}/{data?.tasks.length || 0}</p><p className="text-xs text-muted">tasks done</p></div>
              <div className="rounded-ctl bg-bg p-3"><p className="text-2xl font-extrabold">{Math.floor(mins / 60)}h {mins % 60}m</p><p className="text-xs text-muted">focused</p></div>
            </div>
          </Panel>
        </div>
      </div>}
    </div>
  )
}

function AddTask({ day, userId, onAdd }) {
  const [f, setF] = useState({ title: '', time: '18:00', duration: '45' }); const [busy, setBusy] = useState(false)
  async function add(e) {
    e.preventDefault(); if (!f.title.trim()) return
    setBusy(true)
    const row = { user_id: userId, title: f.title.trim(), due_at: new Date(`${day}T${f.time}`).toISOString(), duration_min: Number(f.duration) || null }
    const res = await insertOrQueue('study_tasks', row)
    setBusy(false)
    if (res.queued) { onAdd({ id: `q${Date.now()}`, ...row, done_at: null }); setF({ ...f, title: '' }) }
    else if (!res.error) { onAdd(res.data); setF({ ...f, title: '' }) }
  }
  const cls = 'h-10 rounded-ctl border border-line bg-surface px-2 text-sm outline-none focus:border-ink'
  return (
    <form onSubmit={add} className="mb-2 flex flex-wrap gap-2">
      <input value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. Revise brachial plexus" aria-label="Task" className={`${cls} min-w-0 flex-1 px-3`} />
      <input type="time" value={f.time} onChange={e => setF({ ...f, time: e.target.value })} aria-label="Time" className={cls} />
      <select value={f.duration} onChange={e => setF({ ...f, duration: e.target.value })} aria-label="Duration" className={cls}>{[25, 45, 60, 90, 120].map(m => <option key={m} value={m}>{m} min</option>)}</select>
      <button disabled={busy} aria-label="Add task" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321] disabled:opacity-50"><Plus className="h-4 w-4" /></button>
    </form>
  )
}

function Reminders({ userId, list, loading, setData }) {
  const [title, setTitle] = useState(''); const [at, setAt] = useState('')
  const perm = 'Notification' in window ? Notification.permission : 'unsupported'
  async function add(e) {
    e.preventDefault(); if (!title.trim() || !at) return
    const { data, error } = await supabase.from('reminders').insert({ user_id: userId, title: title.trim(), remind_at: new Date(at).toISOString(), repeat: 'none' }).select().single()
    if (!error) { setData(d => ({ ...d, reminders: [...d.reminders, data].sort((a, b) => a.remind_at.localeCompare(b.remind_at)) })); setTitle(''); setAt('') }
  }
  async function del(id) { setData(d => ({ ...d, reminders: d.reminders.filter(r => r.id !== id) })); await supabase.from('reminders').delete().eq('id', id) }
  return (
    <Panel title="Reminders" icon={Bell} action={perm === 'default' && <button onClick={() => Notification.requestPermission()} className="text-xs font-semibold underline">Allow alerts</button>}>
      <form onSubmit={add} className="mb-2 flex flex-wrap gap-2">
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Remind me to…" aria-label="Reminder" className="h-10 min-w-0 flex-1 rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink" />
        <input type="datetime-local" value={at} onChange={e => setAt(e.target.value)} aria-label="When" className="h-10 rounded-ctl border border-line bg-surface px-2 text-sm" />
        <button aria-label="Add reminder" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321]"><Plus className="h-4 w-4" /></button>
      </form>
      {loading ? <Rows n={2} /> : list?.length ? <ul className="divide-y divide-line">{list.map(r => (
        <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span className="min-w-0"><span className="block truncate font-medium">{r.title}</span>
          <span className="text-xs text-muted">{new Date(r.remind_at).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></span>
          <button onClick={() => del(r.id)} aria-label="Delete reminder" className="p-1.5 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button></li>))}</ul>
        : <Muted>No upcoming reminders.</Muted>}
      <p className="mt-2 text-xs text-muted">Alerts show while Elitus is open. Phone notifications come with the installable app.</p>
    </Panel>
  )
}

function Pomodoro({ userId, onSession }) {
  const [mode, setMode] = useState('focus'); const len = mode === 'focus' ? 25 * 60 : 5 * 60
  const [left, setLeft] = useState(len); const [running, setRunning] = useState(false); const end = useRef(0)
  useEffect(() => { setLeft(len); setRunning(false) }, [len])
  useEffect(() => {
    if (!running) return
    end.current = Date.now() + left * 1000
    const t = setInterval(async () => {
      const s = Math.max(0, Math.round((end.current - Date.now()) / 1000)); setLeft(s)
      if (s === 0) {
        clearInterval(t); setRunning(false)
        if (mode === 'focus') { await supabase.from('focus_sessions').insert({ user_id: userId, minutes: 25 }); onSession(25) }
        if ('Notification' in window && Notification.permission === 'granted') new Notification(mode === 'focus' ? 'Focus session done. Take a break.' : 'Break over. Back to it.')
        setMode(m => m === 'focus' ? 'break' : 'focus')
      }
    }, 500)
    return () => clearInterval(t)
  }, [running]) // eslint-disable-line react-hooks/exhaustive-deps
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0')
  return (
    <Card className="text-center">
      <div className="mb-3 inline-flex rounded-full bg-bg p-1">{['focus', 'break'].map(m => (
        <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`h-8 rounded-full px-4 text-xs font-semibold capitalize ${mode === m ? 'bg-ink text-bg' : ''}`}>{m}</button>))}</div>
      <p className="font-extrabold tabular-nums" style={{ fontSize: 56 }} aria-live="off">{mm}:{ss}</p>
      <div className="mt-2 flex justify-center gap-2">
        <button onClick={() => setRunning(!running)} aria-label={running ? 'Pause' : 'Start'} className="grid h-12 w-12 place-items-center rounded-full bg-lime text-[#202321]">{running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
        <button onClick={() => { setRunning(false); setLeft(len) }} aria-label="Reset" className="grid h-12 w-12 place-items-center rounded-full border border-line"><RotateCcw className="h-5 w-5" /></button>
      </div>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted"><Timer className="h-3.5 w-3.5" />Finished focus sessions count toward your week.</p>
    </Card>
  )
}
