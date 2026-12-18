import { useMemo, useState } from 'react'
import { Users, Settings2, ShieldAlert, LayoutDashboard, FileQuestion, Globe, Search, Trash2, Plus, KeyRound, Copy } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData, unwrap } from '../lib/useData'
import { Card, Button, Input, Modal, Select, EmptyState } from '../components/ui'
import { Rows, LoadError, Muted } from '../components/Panel'
import AdminSite from './AdminSite'

const TABS = [['overview', 'Overview', LayoutDashboard], ['students', 'Students', Users], ['setup', 'Class setup', Settings2], ['questions', 'Questions', FileQuestion], ['site', 'Class website', Globe], ['moderation', 'Moderation', ShieldAlert]]
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const badge = { pending: 'bg-lime/40', approved: 'bg-line', suspended: 'bg-danger/10 text-danger' }
const tempPassword = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return `Elitus-${a[0].toString(36).slice(0, 5)}${a[1] % 90 + 10}` }

export default function Admin() {
  const [tab, setTab] = useState('overview')
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-2xl font-bold">Admin dashboard</h1>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">{TABS.map(([k, l, I]) => (
        <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium ${tab === k ? 'border-ink bg-ink text-bg' : 'border-line bg-surface'}`}><I className="h-4 w-4" />{l}</button>))}</div>
      {tab === 'overview' && <Overview go={setTab} />}
      {tab === 'students' && <Students />}
      {tab === 'setup' && <Setup />}
      {tab === 'questions' && <Questions />}
      {tab === 'site' && <AdminSite />}
      {tab === 'moderation' && <Moderation />}
    </div>
  )
}

function Overview({ go }) {
  const { data, loading, error, reload } = useData(async () => {
    const day = new Date(); day.setUTCHours(0, 0, 0, 0)
    const n = (q) => q.then(r => { if (r.error) throw r.error; return r.count })
    const head = { count: 'exact', head: true }
    const [pending, approved, suspended, mbbs, bds, posts, resPending, reports, ai] = await Promise.all([
      n(supabase.from('profiles').select('id', head).eq('status', 'pending')), n(supabase.from('profiles').select('id', head).eq('status', 'approved')),
      n(supabase.from('profiles').select('id', head).eq('status', 'suspended')), n(supabase.from('profiles').select('id', head).eq('programme', 'MBBS')),
      n(supabase.from('profiles').select('id', head).eq('programme', 'BDS')), n(supabase.from('posts').select('id', head)),
      n(supabase.from('resources').select('id', head).eq('status', 'pending')), n(supabase.from('reports').select('id', head).eq('resolved', false)),
      n(supabase.from('ai_messages').select('id', head).eq('role', 'user').gte('created_at', day.toISOString())),
    ])
    return { pending, approved, suspended, mbbs, bds, posts, resPending, reports, ai }
  }, [])
  if (error) return <LoadError onRetry={reload} />
  const S = ({ label, v, hot, to }) => (
    <button onClick={() => to && go(to)} className={`rounded-card border p-4 text-left ${hot && v > 0 ? 'border-lime bg-lime/20' : 'border-line bg-surface'}`}>
      <p className="text-3xl font-extrabold">{loading ? '–' : v}</p><p className="text-sm text-muted">{label}</p></button>)
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <S label="Awaiting approval" v={data?.pending} hot to="students" /><S label="Approved students" v={data?.approved} />
      <S label="Suspended" v={data?.suspended} /><S label="MBBS" v={data?.mbbs} /><S label="Dentistry" v={data?.bds} />
      <S label="Open reports" v={data?.reports} hot to="moderation" /><S label="Uploads to review" v={data?.resPending} hot />
      <S label="Community posts" v={data?.posts} /><S label="Tutor messages today" v={data?.ai} />
    </div>
  )
}

function Students() {
  const { user } = useAuth()
  const [q, setQ] = useState(''); const [filter, setFilter] = useState('pending'); const [reset, setReset] = useState(null)
  const { data, loading, error, reload, setData } = useData(() => supabase.from('profiles').select('id,full_name,matric_no,programme,level,status,role,created_at').order('created_at', { ascending: false }).then(unwrap), [])
  const list = useMemo(() => (data || []).filter(p => (filter === 'all' || p.status === filter) &&
    (!q || `${p.full_name} ${p.matric_no}`.toLowerCase().includes(q.toLowerCase()))), [data, filter, q])
  async function patch(id, change) {
    const prev = data
    setData(d => d.map(p => p.id === id ? { ...p, ...change } : p))
    const { error: e } = await supabase.from('profiles').update(change).eq('id', id)
    if (e) { setData(prev); window.alert('Couldn’t save that change.') }
  }
  return (
    <div className="space-y-4">
      <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or matric number" aria-label="Search students" className="h-11 w-full rounded-ctl border border-line bg-surface pl-10 pr-3 text-sm outline-none focus:border-ink" /></div>
      <div className="flex gap-2 overflow-x-auto">{['pending', 'approved', 'suspended', 'all'].map(f => (
        <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`h-9 shrink-0 rounded-full border px-4 text-sm font-medium capitalize ${filter === f ? 'border-lime bg-lime text-[#202321]' : 'border-line bg-surface'}`}>{f}{data && ` (${f === 'all' ? data.length : data.filter(p => p.status === f).length})`}</button>))}</div>
      {error ? <LoadError onRetry={reload} /> : loading ? <Card><Rows n={5} /></Card> : (
        <Card className="py-1">{list.length ? <ul className="divide-y divide-line">{list.map(p => { const me = p.id === user.id; return (
          <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.full_name}{me && ' (you)'}</p>
              <p className="text-xs text-muted">{p.matric_no} · {p.programme === 'BDS' ? 'Dentistry' : 'Medicine'} · {p.level}</p></div>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${badge[p.status]}`}>{p.status}</span>
            {!me && <div className="flex flex-wrap items-center gap-1.5">
              {p.status !== 'approved' && <Button className="h-9 px-3 text-xs" onClick={() => patch(p.id, { status: 'approved' })}>Approve</Button>}
              {p.status === 'approved' && <Button variant="outline" className="h-9 px-3 text-xs" onClick={() => window.confirm(`Suspend ${p.full_name}?`) && patch(p.id, { status: 'suspended' })}>Suspend</Button>}
              <select value={p.role} onChange={e => patch(p.id, { role: e.target.value })} aria-label="Role" className="h-9 rounded-ctl border border-line bg-surface px-2 text-xs"><option value="student">Student</option><option value="moderator">Moderator</option><option value="admin">Admin</option></select>
              <button onClick={() => setReset({ user: p, pw: tempPassword() })} aria-label="Reset password" className="grid h-9 w-9 place-items-center rounded-ctl border border-line hover:bg-line/60"><KeyRound className="h-4 w-4" /></button>
            </div>}
          </li>) })}</ul> : <EmptyState icon={Users} title={filter === 'pending' ? 'Nobody is waiting' : 'No students found'} text={filter === 'pending' ? 'New sign-ups will appear here for approval.' : 'Try another filter or search.'} />}</Card>)}
      <ResetModal state={reset} onClose={() => setReset(null)} />
    </div>
  )
}

function ResetModal({ state, onClose }) {
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [err, setErr] = useState('')
  const close = () => { setDone(false); setErr(''); onClose() }
  async function run() {
    setBusy(true); setErr('')
    const { error } = await supabase.functions.invoke('admin-reset-password', { body: { user_id: state.user.id, password: state.pw } })
    setBusy(false); error ? setErr('Couldn’t reset the password. Try again.') : setDone(true)
  }
  if (!state) return null
  return (
    <Modal open onClose={close} title="Reset password">
      <p className="text-sm text-muted">Set a temporary password for <b className="text-ink">{state.user.full_name}</b> ({state.user.matric_no}). Share it privately and ask them to change it in Settings.</p>
      <div className="my-4 flex items-center justify-between rounded-ctl bg-bg p-3 font-mono text-sm"><span>{state.pw}</span>
        <button onClick={() => navigator.clipboard.writeText(state.pw)} aria-label="Copy password" className="p-1"><Copy className="h-4 w-4" /></button></div>
      {err && <p role="alert" className="mb-3 text-sm text-danger">{err}</p>}
      {done ? <p role="status" className="rounded-ctl bg-lime/25 p-3 text-sm">Password changed. Copy it above and send it to the student.</p>
        : <Button onClick={run} loading={busy} className="w-full">Set this password</Button>}
    </Modal>)
}

function Setup() {
  const { user } = useAuth()
  const { data, loading, error, reload, setData } = useData(async () => {
    const [countdowns, timetable, codes] = await Promise.all([
      supabase.from('countdowns').select('*').order('target_at').then(unwrap), supabase.from('timetable_entries').select('*').order('day_of_week').order('starts').then(unwrap),
      supabase.from('invite_codes').select('*').order('created_at', { ascending: false }).then(unwrap)])
    return { countdowns, timetable, codes }
  }, [])
  const [cd, setCd] = useState({ kind: 'exam', label: '', target_at: '' }); const [tt, setTt] = useState({ day_of_week: '1', starts: '08:00', ends: '10:00', title: '', venue: '' }); const [code, setCode] = useState({ code: '', max_uses: '250' })
  const add = async (table, key, row) => { const { data: r, error: e } = await supabase.from(table).insert(row).select().single(); if (e) return window.alert('Couldn’t save. Check the details.'); setData(d => ({ ...d, [key]: [...d[key], r] })); return true }
  const del = async (table, key, col, id) => { const { error: e } = await supabase.from(table).delete().eq(col, id); if (!e) setData(d => ({ ...d, [key]: d[key].filter(x => x[col] !== id) })) }
  if (error) return <LoadError onRetry={reload} />
  if (loading) return <Card><Rows n={4} /></Card>
  const f = 'h-10 rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink'
  return (
    <div className="space-y-5">
      <Card><h2 className="font-semibold">Countdown dates</h2><p className="mb-3 text-sm text-muted">Graduation and exam dates shown on every student’s Home.</p>
        <form onSubmit={async e => { e.preventDefault(); if (!cd.label.trim() || !cd.target_at) return; if (await add('countdowns', 'countdowns', { kind: cd.kind, label: cd.label.trim(), target_at: new Date(cd.target_at).toISOString() })) setCd({ ...cd, label: '', target_at: '' }) }} className="mb-3 flex flex-wrap gap-2">
          <select value={cd.kind} onChange={e => setCd({ ...cd, kind: e.target.value })} aria-label="Type" className={f}><option value="graduation">Graduation</option><option value="exam">Exam</option><option value="other">Other</option></select>
          <input value={cd.label} onChange={e => setCd({ ...cd, label: e.target.value })} placeholder="Label, e.g. Anatomy exam" aria-label="Label" className={`${f} min-w-0 flex-1`} />
          <input type="datetime-local" value={cd.target_at} onChange={e => setCd({ ...cd, target_at: e.target.value })} aria-label="Date" className={f} />
          <button aria-label="Add date" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321]"><Plus className="h-4 w-4" /></button></form>
        {data.countdowns.length ? <ul className="divide-y divide-line">{data.countdowns.map(c => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span><b className="capitalize">{c.kind}</b> · {c.label} · {new Date(c.target_at).toLocaleString()}</span>
            <button onClick={() => del('countdowns', 'countdowns', 'id', c.id)} aria-label="Delete" className="p-1.5 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button></li>))}</ul> : <Muted>No dates set.</Muted>}</Card>

      <Card><h2 className="font-semibold">Weekly timetable</h2><p className="mb-3 text-sm text-muted">Shown as “Today’s timetable” on Home.</p>
        <form onSubmit={async e => { e.preventDefault(); if (!tt.title.trim()) return; if (await add('timetable_entries', 'timetable', { day_of_week: Number(tt.day_of_week), starts: tt.starts, ends: tt.ends, title: tt.title.trim(), venue: tt.venue.trim() || null })) setTt({ ...tt, title: '', venue: '' }) }} className="mb-3 flex flex-wrap gap-2">
          <select value={tt.day_of_week} onChange={e => setTt({ ...tt, day_of_week: e.target.value })} aria-label="Day" className={f}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
          <input type="time" value={tt.starts} onChange={e => setTt({ ...tt, starts: e.target.value })} aria-label="Start" className={f} /><input type="time" value={tt.ends} onChange={e => setTt({ ...tt, ends: e.target.value })} aria-label="End" className={f} />
          <input value={tt.title} onChange={e => setTt({ ...tt, title: e.target.value })} placeholder="Class, e.g. Anatomy lecture" aria-label="Class" className={`${f} min-w-0 flex-1`} />
          <input value={tt.venue} onChange={e => setTt({ ...tt, venue: e.target.value })} placeholder="Venue" aria-label="Venue" className={`${f} w-32`} />
          <button aria-label="Add class" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321]"><Plus className="h-4 w-4" /></button></form>
        {data.timetable.length ? <ul className="divide-y divide-line">{data.timetable.map(t => (
          <li key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span><b>{DAYS[t.day_of_week].slice(0, 3)}</b> {t.starts.slice(0, 5)}–{t.ends.slice(0, 5)} · {t.title}{t.venue && ` · ${t.venue}`}</span>
            <button onClick={() => del('timetable_entries', 'timetable', 'id', t.id)} aria-label="Delete" className="p-1.5 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button></li>))}</ul> : <Muted>No classes yet.</Muted>}</Card>

      <Card><h2 className="font-semibold">Class codes</h2><p className="mb-3 text-sm text-muted">Students need a valid code to sign up.</p>
        <form onSubmit={async e => { e.preventDefault(); const c = code.code.trim().toUpperCase(); if (!c) return; if (await add('invite_codes', 'codes', { code: c, max_uses: Number(code.max_uses) || 250 })) setCode({ ...code, code: '' }) }} className="mb-3 flex flex-wrap gap-2">
          <input value={code.code} onChange={e => setCode({ ...code, code: e.target.value })} placeholder="New code" aria-label="Code" className={`${f} min-w-0 flex-1 uppercase`} />
          <input type="number" min="1" value={code.max_uses} onChange={e => setCode({ ...code, max_uses: e.target.value })} aria-label="Max uses" className={`${f} w-24`} />
          <button aria-label="Add code" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321]"><Plus className="h-4 w-4" /></button></form>
        <ul className="divide-y divide-line">{data.codes.map(c => (
          <li key={c.code} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span className="font-mono">{c.code} <span className="font-sans text-muted">· {c.uses}/{c.max_uses} used</span></span>
            <button onClick={() => window.confirm(`Delete code ${c.code}?`) && del('invite_codes', 'codes', 'code', c.code)} aria-label="Delete code" className="p-1.5 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button></li>))}</ul></Card>
    </div>
  )
}

function Moderation() {
  const { user } = useAuth()
  const { data, loading, error, reload, setData } = useData(() => supabase.from('reports')
    .select('*, post:posts(id,body,is_hidden,author:profiles!posts_author_id_fkey(full_name)), reporter:profiles!reports_reporter_id_fkey(full_name)')
    .eq('resolved', false).order('created_at', { ascending: false }).then(unwrap), [])
  const done = (id) => setData(d => d.filter(r => r.id !== id))
  async function dismiss(r) { await supabase.from('reports').update({ resolved: true }).eq('id', r.id); done(r.id) }
  async function hide(r) { await supabase.from('posts').update({ is_hidden: true }).eq('id', r.post.id); await supabase.from('reports').update({ resolved: true }).eq('post_id', r.post.id); done(r.id) }
  async function del(r) { if (!window.confirm('Delete this post permanently?')) return; await supabase.from('posts').delete().eq('id', r.post.id); done(r.id) }
  if (error) return <LoadError onRetry={reload} />
  if (loading) return <Card><Rows n={3} /></Card>
  return data.length ? <div className="space-y-3">{data.map(r => (
    <Card key={r.id}>
      <p className="text-xs text-muted">Reported by {r.reporter?.full_name} · {new Date(r.created_at).toLocaleString()}</p>
      {r.post ? <><p className="mt-2 text-sm font-semibold">{r.post.author?.full_name}{r.post.is_hidden && ' · hidden'}</p><p className="mt-1 whitespace-pre-wrap text-sm">{r.post.body}</p></> : <p className="mt-2 text-sm text-muted">The reported content no longer exists.</p>}
      <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" className="h-9 px-4 text-xs" onClick={() => dismiss(r)}>Dismiss</Button>
        {r.post && !r.post.is_hidden && <Button variant="outline" className="h-9 px-4 text-xs" onClick={() => hide(r)}>Hide post</Button>}
        {r.post && <Button variant="dark" className="h-9 px-4 text-xs" onClick={() => del(r)}>Delete post</Button>}</div>
    </Card>))}</div> : <Card><EmptyState icon={ShieldAlert} title="No open reports" text="Reported posts will appear here for review." /></Card>
}

function Questions() {
  const { user } = useAuth()
  const blank = { subject_id: '', topic: '', difficulty: '2', stem: '', options: ['', '', '', ''], answer: '0', explanation: '', daily_on: '' }
  const [f, setF] = useState(blank); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const { data, loading, error, reload, setData } = useData(async () => {
    const [subjects, qs] = await Promise.all([supabase.from('subjects').select('*').order('name').then(unwrap), supabase.from('quiz_questions').select('id,stem,topic,difficulty,daily_on,subject_id').order('created_at', { ascending: false }).limit(100).then(unwrap)])
    return { subjects, qs }
  }, [])
  async function save(e) {
    e.preventDefault(); setErr('')
    const opts = f.options.map(o => o.trim())
    if (!f.subject_id || !f.stem.trim()) return setErr('Choose a subject and write the question.')
    if (opts.some(o => !o)) return setErr('Fill in every option shown, or leave out option E.')
    setBusy(true)
    const { data: q, error: e1 } = await supabase.from('quiz_questions').insert({ subject_id: f.subject_id, topic: f.topic.trim() || null, difficulty: Number(f.difficulty), type: 'mcq', stem: f.stem.trim(), options: opts, daily_on: f.daily_on || null, created_by: user.id }).select('id,stem,topic,difficulty,daily_on,subject_id').single()
    if (e1) { setBusy(false); return setErr(e1.code === '23505' ? 'Another question is already set for that day.' : 'Couldn’t save the question.') }
    const { error: e2 } = await supabase.from('quiz_keys').insert({ question_id: q.id, answer: Number(f.answer), explanation: f.explanation.trim() || null })
    setBusy(false)
    if (e2) { await supabase.from('quiz_questions').delete().eq('id', q.id); return setErr('Couldn’t save the answer key.') }
    setData(d => ({ ...d, qs: [q, ...d.qs] })); setF({ ...blank, subject_id: f.subject_id, topic: f.topic })
  }
  async function del(id) { if (!window.confirm('Delete this question?')) return; const { error: e } = await supabase.from('quiz_questions').delete().eq('id', id); if (!e) setData(d => ({ ...d, qs: d.qs.filter(q => q.id !== id) })) }
  const inp = 'h-10 w-full rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink'
  if (error) return <LoadError onRetry={reload} />
  return (
    <div className="space-y-5">
      <Card><h2 className="mb-3 font-semibold">Add a multiple-choice question</h2>
        <form onSubmit={save} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select id="qs" label="Subject" value={f.subject_id} onChange={e => setF({ ...f, subject_id: e.target.value })}><option value="">Choose</option>{data?.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
            <Input id="qt" label="Topic" value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })} placeholder="e.g. Brachial plexus" />
            <Select id="qd" label="Difficulty" value={f.difficulty} onChange={e => setF({ ...f, difficulty: e.target.value })}><option value="1">Easy</option><option value="2">Medium</option><option value="3">Hard</option></Select>
          </div>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Question</span><textarea rows={3} value={f.stem} onChange={e => setF({ ...f, stem: e.target.value })} className="w-full rounded-ctl border border-line bg-surface p-3 text-sm outline-none focus:border-ink" /></label>
          <div className="space-y-2">{f.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2"><input type="radio" name="correct" checked={f.answer === String(i)} onChange={() => setF({ ...f, answer: String(i) })} aria-label={`Option ${'ABCDE'[i]} is correct`} className="h-4 w-4 accent-[#C7F000]" />
              <span className="w-5 text-sm font-bold">{'ABCDE'[i]}</span><input value={o} onChange={e => setF({ ...f, options: f.options.map((x, j) => j === i ? e.target.value : x) })} className={inp} aria-label={`Option ${'ABCDE'[i]}`} /></div>))}
            {f.options.length < 5 && <button type="button" onClick={() => setF({ ...f, options: [...f.options, ''] })} className="text-sm font-semibold underline">Add option E</button>}
            <p className="text-xs text-muted">Select the circle next to the correct answer.</p></div>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Explanation (shown after answering)</span><textarea rows={2} value={f.explanation} onChange={e => setF({ ...f, explanation: e.target.value })} className="w-full rounded-ctl border border-line bg-surface p-3 text-sm outline-none focus:border-ink" /></label>
          <Input id="qdaily" type="date" label="Question of the day on (optional)" value={f.daily_on} onChange={e => setF({ ...f, daily_on: e.target.value })} />
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
          <Button type="submit" loading={busy}>Save question</Button>
        </form></Card>
      <Card><h2 className="mb-2 font-semibold">Question bank {data && `(${data.qs.length})`}</h2>
        {loading ? <Rows /> : data.qs.length ? <ul className="divide-y divide-line">{data.qs.map(q => (
          <li key={q.id} className="flex items-center justify-between gap-3 py-2.5"><span className="min-w-0 text-sm"><span className="line-clamp-1 font-medium">{q.stem}</span><span className="text-xs text-muted">{data.subjects.find(s => s.id === q.subject_id)?.name}{q.topic && ` · ${q.topic}`} · {['Easy', 'Medium', 'Hard'][q.difficulty - 1]}{q.daily_on && ` · daily ${q.daily_on}`}</span></span>
            <button onClick={() => del(q.id)} aria-label="Delete question" className="p-1.5 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button></li>))}</ul> : <Muted>No questions yet.</Muted>}</Card>
    </div>
  )
}
