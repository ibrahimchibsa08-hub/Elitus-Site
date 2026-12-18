import { useEffect, useMemo, useRef, useState } from 'react'
import { ListChecks, Lightbulb, Timer, Trophy, History, Check, X, ChevronLeft } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData, unwrap, localDate } from '../lib/useData'
import { Card, Button, Select, EmptyState } from '../components/ui'
import { Rows, LoadError, Muted } from '../components/Panel'

const L = 'ABCDE'
const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]] } return x }
const pct = (s, t) => (t ? Math.round((s / t) * 100) : 0)

export default function Quiz() {
  const [tab, setTab] = useState('take'); const [session, setSession] = useState(null); const [review, setReview] = useState(null)
  if (session) return <Runner session={session} onExit={() => setSession(null)} />
  if (review) return <Review attempt={review} onBack={() => setReview(null)} />
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Quiz Centre</h1>
      <div className="flex gap-2 overflow-x-auto">{[['take', 'Take a quiz', ListChecks], ['history', 'My results', History], ['board', 'Leaderboard', Trophy]].map(([k, l, I]) => (
        <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium ${tab === k ? 'border-ink bg-ink text-bg' : 'border-line bg-surface'}`}><I className="h-4 w-4" />{l}</button>))}</div>
      {tab === 'take' && <Take start={setSession} />}
      {tab === 'history' && <Results open={setReview} />}
      {tab === 'board' && <Board />}
    </div>
  )
}

function Take({ start }) {
  const [f, setF] = useState({ subject: 'all', difficulty: 'any', count: '10', mode: 'practice', pub: false }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const { data: subjects } = useData(() => supabase.from('subjects').select('*').order('name').then(unwrap), [])
  const { data: daily, loading } = useData(() => supabase.from('quiz_questions').select('*').eq('daily_on', localDate()).maybeSingle().then(unwrap), [])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  async function go(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    let q = supabase.from('quiz_questions').select('*').eq('type', 'mcq').limit(300)
    if (f.subject !== 'all') q = q.eq('subject_id', f.subject)
    if (f.difficulty !== 'any') q = q.eq('difficulty', Number(f.difficulty))
    const { data, error } = await q; setBusy(false)
    if (error) return setErr('Couldn’t load questions. Try again.')
    if (!data.length) return setErr('No questions for that selection yet. Try another subject or ask your class admin to add some.')
    const n = Math.min(Number(f.count), data.length)
    start({ questions: shuffle(data).slice(0, n), mode: f.mode, subject_id: f.subject === 'all' ? null : f.subject, pub: f.pub, seconds: f.mode === 'timed' ? n * 60 : null })
  }
  return (
    <>
      <Card className="flex items-center justify-between gap-4">
        <div className="min-w-0"><p className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4" />Question of the day</p>
          <p className="mt-1 text-sm text-muted">{loading ? 'Loading…' : daily ? 'One question, one minute.' : 'No question set for today.'}</p></div>
        {daily && <Button onClick={() => start({ questions: [daily], mode: 'daily', subject_id: daily.subject_id, pub: false, seconds: null })}>Answer</Button>}
      </Card>
      <Card>
        <form onSubmit={go} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select id="s" label="Subject" value={f.subject} onChange={set('subject')}><option value="all">All subjects</option>{subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
            <Select id="d" label="Difficulty" value={f.difficulty} onChange={set('difficulty')}><option value="any">Any</option><option value="1">Easy</option><option value="2">Medium</option><option value="3">Hard</option></Select>
            <Select id="c" label="Questions" value={f.count} onChange={set('count')}>{[5, 10, 20, 40].map(n => <option key={n}>{n}</option>)}</Select>
          </div>
          <div className="grid grid-cols-2 gap-2">{[['practice', 'Practice', 'See answers as you go'], ['timed', 'Timed exam', '1 minute per question']].map(([k, t, d]) => (
            <button type="button" key={k} onClick={() => setF({ ...f, mode: k })} aria-pressed={f.mode === k} className={`rounded-ctl border p-3 text-left ${f.mode === k ? 'border-lime bg-lime/25' : 'border-line'}`}><p className="text-sm font-semibold">{t}</p><p className="text-xs text-muted">{d}</p></button>))}</div>
          <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" checked={f.pub} onChange={set('pub')} className="mt-0.5 h-4 w-4 accent-[#C7F000]" /><span>Count this attempt on the class leaderboard<span className="block text-xs text-muted">Otherwise your scores stay private.</span></span></label>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
          <Button type="submit" loading={busy} className="w-full">Start quiz</Button>
        </form>
      </Card>
    </>
  )
}

function Runner({ session, onExit }) {
  const { questions, mode } = session
  const [i, setI] = useState(0); const [ans, setAns] = useState({}); const [left, setLeft] = useState(session.seconds)
  const [result, setResult] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const sent = useRef(false)
  const q = questions[i]; const instant = mode !== 'timed'

  async function submit() {
    if (sent.current) return; sent.current = true; setBusy(true); setErr('')
    const answers = Object.fromEntries(questions.map(x => [x.id, ans[x.id] ?? -1]))
    const { data: attempt, error } = await supabase.rpc('submit_quiz', { p_subject: session.subject_id, p_mode: mode, p_answers: answers, p_public: session.pub })
    if (error) { sent.current = false; setBusy(false); return setErr('Couldn’t submit. Check your connection and try again.') }
    const { data: keys } = await supabase.from('quiz_keys').select('*').in('question_id', questions.map(x => x.id))
    setBusy(false); setResult({ attempt, keys })
  }
  useEffect(() => {
    if (left === null || result) return
    if (left <= 0) { submit(); return }
    const t = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(t)
  }, [left, result]) // eslint-disable-line react-hooks/exhaustive-deps

  if (result) return <ReviewView attempt={result.attempt} questions={questions} keys={result.keys} onBack={onExit} />
  const key = null; void key
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => window.confirm('Leave this quiz? Your answers will be lost.') && onExit()} className="flex items-center gap-1 text-sm font-medium text-muted"><ChevronLeft className="h-4 w-4" />Exit</button>
        <span className="text-sm font-semibold">{i + 1} / {questions.length}</span>
        {left !== null && <span className={`flex items-center gap-1.5 text-sm font-bold tabular-nums ${left < 30 ? 'text-danger' : ''}`}><Timer className="h-4 w-4" />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-lime transition-all" style={{ width: `${((i + 1) / questions.length) * 100}%` }} /></div>
      <Card>
        {q.topic && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{q.topic}</p>}
        <p className="text-[17px] font-semibold leading-snug">{q.stem}</p>
        <div className="mt-4 space-y-2">{q.options.map((o, n) => (
          <button key={n} onClick={() => setAns({ ...ans, [q.id]: n })} aria-pressed={ans[q.id] === n}
            className={`flex w-full items-start gap-3 rounded-ctl border p-3.5 text-left text-sm ${ans[q.id] === n ? 'border-ink bg-lime/30' : 'border-line hover:border-ink'}`}>
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-bg text-xs font-bold">{L[n]}</span><span>{o}</span></button>))}</div>
      </Card>
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      <div className="flex justify-between gap-3">
        <Button variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</Button>
        {i < questions.length - 1 ? <Button variant="dark" onClick={() => setI(i + 1)}>Next</Button>
          : <Button loading={busy} disabled={instant && ans[q.id] === undefined} onClick={() => { const un = questions.filter(x => ans[x.id] === undefined).length; if (!un || window.confirm(`${un} unanswered. Submit anyway?`)) submit() }}>Submit</Button>}
      </div>
    </div>
  )
}

function ReviewView({ attempt, questions, keys, onBack }) {
  const km = Object.fromEntries((keys || []).map(k => [k.question_id, k])); const p = pct(attempt.score, attempt.total)
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <button onClick={onBack} className="flex items-center gap-1 text-sm font-medium text-muted"><ChevronLeft className="h-4 w-4" />Back to Quiz Centre</button>
      <div className="rounded-card bg-[#202321] p-6 text-center text-white"><p className="text-sm text-[#9CA19E] capitalize">{attempt.mode} result</p>
        <p className="mt-1 text-5xl font-extrabold text-lime">{p}%</p><p className="mt-1 text-[#C9CCCA]">{attempt.score} of {attempt.total} correct</p></div>
      {questions.map((q, n) => { const mine = attempt.answers[q.id], k = km[q.id], right = k && mine === k.answer; return (
        <Card key={q.id}>
          <p className="flex items-start gap-2 font-semibold"><span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-white ${right ? 'bg-ink' : 'bg-danger'}`}>{right ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}</span>{n + 1}. {q.stem}</p>
          <ul className="mt-3 space-y-1.5">{q.options.map((o, j) => (
            <li key={j} className={`rounded-ctl px-3 py-2 text-sm ${k && j === k.answer ? 'bg-lime/40 font-semibold' : j === mine ? 'bg-danger/10' : ''}`}>{L[j]}. {o}{k && j === k.answer && ' ✓'}{j === mine && j !== k?.answer && ' (your answer)'}</li>))}</ul>
          {mine === -1 && <p className="mt-2 text-xs text-muted">You skipped this one.</p>}
          {k?.explanation && <p className="mt-3 rounded-ctl bg-bg p-3 text-sm">{k.explanation}</p>}
        </Card>) })}
    </div>
  )
}

function Review({ attempt, onBack }) {
  const { data, error, reload } = useData(async () => {
    const ids = Object.keys(attempt.answers)
    const [qs, keys] = await Promise.all([supabase.from('quiz_questions').select('*').in('id', ids).then(unwrap), supabase.from('quiz_keys').select('*').in('question_id', ids).then(unwrap)])
    return { qs: ids.map(id => qs.find(q => q.id === id)).filter(Boolean), keys }
  }, [])
  if (error) return <LoadError onRetry={reload} />
  if (!data) return <Card><Rows n={4} /></Card>
  return <ReviewView attempt={attempt} questions={data.qs} keys={data.keys} onBack={onBack} />
}

function Results({ open }) {
  const { user } = useAuth()
  const { data, loading, error, reload } = useData(async () => {
    const attempts = await supabase.from('quiz_attempts').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(30).then(unwrap)
    const ids = [...new Set(attempts.slice(0, 15).flatMap(a => Object.keys(a.answers)))]
    if (!ids.length) return { attempts, weak: [] }
    const [qs, keys] = await Promise.all([supabase.from('quiz_questions').select('id,topic').in('id', ids).then(unwrap), supabase.from('quiz_keys').select('question_id,answer').in('question_id', ids).then(unwrap)])
    const topic = Object.fromEntries(qs.map(q => [q.id, q.topic])), key = Object.fromEntries(keys.map(k => [k.question_id, k.answer])), t = {}
    attempts.slice(0, 15).forEach(a => Object.entries(a.answers).forEach(([id, v]) => { const n = topic[id]; if (!n) return; t[n] ??= { c: 0, n: 0 }; t[n].n++; if (v === key[id]) t[n].c++ }))
    return { attempts, weak: Object.entries(t).filter(([, v]) => v.n >= 2).map(([name, v]) => ({ name, p: pct(v.c, v.n), n: v.n })).sort((a, b) => a.p - b.p).slice(0, 5) }
  }, [])
  if (error) return <LoadError onRetry={reload} />
  if (loading) return <Card><Rows n={4} /></Card>
  if (!data.attempts.length) return <Card><EmptyState icon={History} title="No attempts yet" text="Your quiz results and weak topics will appear here. Only you can see them." /></Card>
  return (
    <>
      {data.weak.length > 0 && <Card><h2 className="font-semibold">Topics to revise</h2><p className="mb-3 text-sm text-muted">Based on your recent answers.</p>
        <ul className="space-y-2.5">{data.weak.map(w => (<li key={w.name}><div className="flex justify-between text-sm"><span className="font-medium">{w.name}</span><span className="text-muted">{w.p}% · {w.n} answered</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"><div className={`h-full ${w.p < 50 ? 'bg-danger' : 'bg-lime'}`} style={{ width: `${w.p}%` }} /></div></li>))}</ul></Card>}
      <Card className="py-1"><ul className="divide-y divide-line">{data.attempts.map(a => (
        <li key={a.id}><button onClick={() => open(a)} className="flex w-full items-center justify-between gap-3 py-3 text-left">
          <span><span className="block text-sm font-semibold capitalize">{a.mode} · {a.total} questions</span><span className="text-xs text-muted">{new Date(a.created_at).toLocaleString()}{a.is_public && ' · on leaderboard'}</span></span>
          <span className="text-lg font-extrabold">{pct(a.score, a.total)}%</span></button></li>))}</ul></Card>
    </>
  )
}

function Board() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useData(async () => {
    const rows = await supabase.from('quiz_attempts').select('user_id,score,total,user:profiles!quiz_attempts_user_id_fkey(full_name)').eq('is_public', true).limit(1000).then(unwrap)
    const m = {}; rows.forEach(r => { const u = (m[r.user_id] ??= { id: r.user_id, name: r.user?.full_name, s: 0, t: 0 }); u.s += r.score; u.t += r.total })
    return Object.values(m).filter(u => u.t >= 10).map(u => ({ ...u, p: pct(u.s, u.t) })).sort((a, b) => b.p - a.p || b.t - a.t).slice(0, 20)
  }, [])
  if (error) return <LoadError onRetry={reload} />
  if (loading) return <Card><Rows n={5} /></Card>
  return data.length ? <Card className="py-1"><ul className="divide-y divide-line">{data.map((u, n) => (
    <li key={u.id} className={`flex items-center gap-3 py-3 ${u.id === user.id ? 'font-semibold' : ''}`}><span className="w-7 text-center font-extrabold">{n + 1}</span><span className="flex-1 truncate text-sm">{u.name}{u.id === user.id && ' (you)'}</span>
      <span className="text-xs text-muted">{u.t} questions</span><span className="w-12 text-right font-extrabold">{u.p}%</span></li>))}</ul></Card>
    : <Card><EmptyState icon={Trophy} title="No one on the board yet" text="Tick “Count this attempt on the class leaderboard” when you start a quiz. You need 10 questions answered to appear." /></Card>
}
