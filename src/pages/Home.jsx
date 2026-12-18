import { useState } from 'react'
import { Link } from 'react-router-dom'
import { GraduationCap, CalendarClock, Clock, Megaphone, CalendarDays, Circle, Plus, Lightbulb, Sparkles, BookOpen, ListChecks, Bone, Users } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { insertOrQueue } from '../lib/queue'
import { useData, unwrap, localDate } from '../lib/useData'
import { Panel, Muted, Rows, LoadError } from '../components/Panel'
import { Card, Skeleton } from '../components/ui'

const daysTo = (d) => Math.max(0, Math.ceil((new Date(d) - Date.now()) / 864e5))
const fmtDay = (d) => new Date(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
const quick = [
  { to: '/tutor', label: 'AI Tutor', icon: Sparkles }, { to: '/academics', label: 'Materials', icon: BookOpen },
  { to: '/quiz', label: 'Quizzes', icon: ListChecks }, { to: '/anatomy', label: '3D Anatomy', icon: Bone },
  { to: '/study', label: 'Study plan', icon: CalendarDays }, { to: '/community', label: 'Community', icon: Users },
]

export default function Home() {
  const { profile, user } = useAuth()
  const [task, setTask] = useState(''); const [adding, setAdding] = useState(false)
  const { data, loading, error, reload, setData } = useData(async () => {
    const now = new Date().toISOString()
    const [countdowns, timetable, announcements, events, tasks, daily] = await Promise.all([
      supabase.from('countdowns').select('*').gte('target_at', now).order('target_at'),
      supabase.from('timetable_entries').select('*').eq('day_of_week', new Date().getDay()).order('starts'),
      supabase.from('announcements').select('id,title,body,pinned,created_at').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(3),
      supabase.from('events').select('id,title,starts_at,location').gte('starts_at', now).order('starts_at').limit(3),
      supabase.from('study_tasks').select('id,title,due_at').is('done_at', null).order('due_at', { nullsFirst: false }).limit(6),
      supabase.from('quiz_questions').select('id,stem').eq('daily_on', localDate()).maybeSingle(),
    ].map(p => p.then(unwrap)))
    return { countdowns, timetable, announcements, events, tasks, daily }
  }, [])

  async function addTask(e) {
    e.preventDefault(); if (!task.trim()) return
    setAdding(true)
    const row = { title: task.trim(), user_id: user.id }
    const res = await insertOrQueue('study_tasks', row)
    setAdding(false)
    if (res.queued) { setData(d => ({ ...d, tasks: [{ id: `q${Date.now()}`, title: row.title, due_at: null }, ...d.tasks] })); setTask('') }
    else if (!res.error) { setData(d => ({ ...d, tasks: [res.data, ...d.tasks] })); setTask('') }
  }
  async function complete(id) {
    if (String(id).startsWith('q')) return
    setData(d => ({ ...d, tasks: d.tasks.filter(t => t.id !== id) }))
    const { error: er } = await supabase.from('study_tasks').update({ done_at: new Date().toISOString() }).eq('id', id)
    if (er) reload()
  }

  const grad = data?.countdowns.find(c => c.kind === 'graduation')
  const exam = data?.countdowns.find(c => c.kind === 'exam')
  const isAdmin = profile?.role === 'admin'
  const adminHint = (what) => isAdmin ? `Add ${what} from the admin dashboard.` : `Nothing yet. Your class admin will add ${what}.`

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold lg:text-3xl">{greeting()}, {profile?.full_name?.split(' ')[0]}</h1>
        <p className="mt-1 text-sm text-muted">{profile?.programme === 'BDS' ? 'Dentistry' : 'Medicine'} · {profile?.level} · {fmtDay(new Date())}</p>
      </div>
      {error ? <LoadError onRetry={reload} /> : <>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-card bg-[#202321] p-5 text-white">
            <p className="flex items-center gap-2 text-sm text-[#9CA19E]"><GraduationCap className="h-4 w-4" />Graduation</p>
            {loading ? <Skeleton className="mt-3 h-10 w-32 !bg-white/10" /> : grad
              ? <p className="mt-2"><span className="text-4xl font-extrabold text-lime">{daysTo(grad.target_at)}</span> <span className="text-[#C9CCCA]">days to go</span></p>
              : <p className="mt-3 text-sm text-[#9CA19E]">Date not set yet.</p>}
          </div>
          <Card>
            <p className="flex items-center gap-2 text-sm text-muted"><CalendarClock className="h-4 w-4" />Next exam</p>
            {loading ? <Skeleton className="mt-3 h-10 w-40" /> : exam
              ? <p className="mt-2"><span className="text-4xl font-extrabold">{daysTo(exam.target_at)}</span> <span className="text-muted">days · {exam.label}, {fmtDay(exam.target_at)}</span></p>
              : <p className="mt-3 text-sm text-muted">No exam scheduled.</p>}
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Today’s timetable" icon={Clock}>
            {loading ? <Rows /> : data.timetable.length ? <ul className="divide-y divide-line">{data.timetable.map(t => (
              <li key={t.id} className="flex gap-3 py-2.5 text-sm"><span className="w-12 shrink-0 font-semibold">{t.starts.slice(0, 5)}</span><span className="min-w-0"><span className="block truncate">{t.title}</span>{t.venue && <span className="text-xs text-muted">{t.venue}</span>}</span></li>))}
            </ul> : <Muted>No classes today.</Muted>}
          </Panel>

          <Panel title="My tasks" icon={ListChecks} action={<Link to="/study" className="text-xs font-semibold text-muted hover:text-ink">Study Space</Link>}>
            <form onSubmit={addTask} className="mb-2 flex gap-2">
              <input value={task} onChange={e => setTask(e.target.value)} placeholder="Add a task" aria-label="New task" className="h-10 min-w-0 flex-1 rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink" />
              <button disabled={adding} aria-label="Add task" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321] disabled:opacity-50"><Plus className="h-4 w-4" /></button>
            </form>
            {loading ? <Rows /> : data.tasks.length ? <ul>{data.tasks.map(t => (
              <li key={t.id}><button onClick={() => complete(t.id)} className="flex w-full items-center gap-3 rounded-ctl py-2 text-left text-sm hover:bg-line/40">
                <Circle className="h-4 w-4 shrink-0 text-muted" /><span className="truncate">{t.title}</span></button></li>))}
            </ul> : <Muted>You’re all caught up.</Muted>}
          </Panel>

          <Panel title="Announcements" icon={Megaphone}>
            {loading ? <Rows /> : data.announcements.length ? <ul className="space-y-3">{data.announcements.map(a => (
              <li key={a.id} className="text-sm"><p className="font-semibold">{a.pinned && '📌 '}{a.title}</p><p className="line-clamp-2 text-muted">{a.body}</p></li>))}
            </ul> : <Muted>{adminHint('announcements')}</Muted>}
          </Panel>

          <Panel title="Upcoming events" icon={CalendarDays} action={<Link to="/class-life" className="text-xs font-semibold text-muted hover:text-ink">View all</Link>}>
            {loading ? <Rows /> : data.events.length ? <ul className="divide-y divide-line">{data.events.map(ev => (
              <li key={ev.id} className="py-2.5 text-sm"><p className="font-medium">{ev.title}</p><p className="text-xs text-muted">{fmtDay(ev.starts_at)}{ev.location && ` · ${ev.location}`}</p></li>))}
            </ul> : <Muted>{adminHint('events')}</Muted>}
          </Panel>

          <Panel title="Question of the day" icon={Lightbulb}>
            {loading ? <Rows n={2} /> : data.daily
              ? <><p className="text-sm">{data.daily.stem}</p><Link to="/quiz" className="mt-4 inline-flex h-10 items-center rounded-ctl bg-lime px-4 text-sm font-semibold text-[#202321]">Answer</Link></>
              : <Muted>No question today.</Muted>}
          </Panel>

          <Panel title="Quick access">
            <div className="grid grid-cols-3 gap-2">{quick.map(q => (
              <Link key={q.to} to={q.to} className="flex flex-col items-center gap-1.5 rounded-ctl border border-line p-3 text-center text-xs font-medium hover:border-ink">
                <q.icon className="h-5 w-5" />{q.label}</Link>))}
            </div>
          </Panel>
        </div>
      </>}
    </div>
  )
}
