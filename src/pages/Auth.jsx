import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, MailCheck, Hourglass, CheckCircle2 } from 'lucide-react'
import { Logo, Mark } from '../components/Logo'
import { Button, Input } from '../components/ui'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { MATRIC_RE, normalizeMatric, programmeOf, matricToLogin } from '../lib/matric'

const friendly = (m = '') =>
  /invalid login/i.test(m) ? 'Matric number or password is incorrect.' :
  /already registered/i.test(m) ? 'An account with this matric number already exists.' :
  /not confirmed/i.test(m) ? 'Confirm your email first. Check your inbox for the link.' :
  /database error saving/i.test(m) ? 'That class code is no longer valid. Ask your class admin for the current one.' :
  /rate limit/i.test(m) ? 'Too many attempts. Wait a minute and try again.' : m || 'Something went wrong. Try again.'
const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e)
export const strength = (p) => [p.length >= 8, /[a-z]/.test(p) && /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p), p.length >= 12].filter(Boolean).length

function Shell({ title, sub, children, footer }) {
  return (
    <div className="grid min-h-full lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden flex-col justify-between bg-[#202321] p-12 text-white lg:flex">
        <div className="[&_span]:!text-white"><Logo size={34} /></div>
        <div>
          <p className="text-4xl font-bold leading-tight">One class.<br />One community.<br />One academic home.</p>
          <p className="mt-4 max-w-sm text-[#9CA19E]">The digital campus for our MBBS and Dentistry class, from first lecture to graduation.</p>
        </div>
        <div className="h-1.5 w-16 rounded-full bg-lime" />
      </aside>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo size={30} /></div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {sub && <p className="mt-1.5 text-sm text-muted">{sub}</p>}
          <div className="mt-7">{children}</div>
          {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
        </div>
      </main>
    </div>
  )
}
const Alert = ({ tone = 'error', children }) => children ? (
  <p role="alert" className={`mb-4 rounded-ctl px-3.5 py-2.5 text-sm ${tone === 'error' ? 'bg-danger/10 text-danger' : 'bg-lime/25 text-ink'}`}>{children}</p>) : null

function PasswordField({ id, label, value, onChange, error, meter, autoComplete = 'new-password' }) {
  const [show, setShow] = useState(false)
  const s = strength(value)
  return (
    <div>
      <div className="relative">
        <Input id={id} label={label} type={show ? 'text' : 'password'} value={value} onChange={onChange} error={error} autoComplete={autoComplete} className="pr-11" />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-1 top-[30px] grid h-9 w-9 place-items-center text-muted hover:text-ink">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {meter && value && (
        <div className="mt-2 flex items-center gap-2" aria-live="polite">
          <div className="flex flex-1 gap-1">{[0, 1, 2, 3, 4].map(i => <span key={i} className={`h-1 flex-1 rounded-full ${i < s ? (s < 3 ? 'bg-danger' : 'bg-lime') : 'bg-line'}`} />)}</div>
          <span className="text-xs text-muted">{['Too weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'][s]}</span>
        </div>
      )}
    </div>
  )
}

export function Welcome() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-6 text-center">
      <Mark size={72} />
      <p className="mt-6 text-3xl font-extrabold tracking-[0.08em]">ELITUS</p>
      <p className="text-muted">The Digital Campus</p>
      <p className="mt-6 max-w-xs font-medium">One class. One community. One academic home.</p>
      <p className="mt-1 text-sm text-muted">MBBS and Dentistry</p>
      <div className="mt-10 grid w-full max-w-xs gap-3">
        <Link to="/register"><Button className="w-full">Create account</Button></Link>
        <Link to="/login"><Button variant="outline" className="w-full">Sign in</Button></Link>
      </div>
    </div>
  )
}

export function Register() {
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', matric: '', password: '', confirm: '', code: '', terms: false })
  const [errs, setErrs] = useState({}); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const matric = normalizeMatric(f.matric)
  async function submit(e) {
    e.preventDefault(); setMsg('')
    const er = {}
    if (f.name.trim().split(/\s+/).length < 2) er.name = 'Enter your first and last name'
    if (!MATRIC_RE.test(matric)) er.matric = 'Use the format CLS/25/MBB/00000 or CLS/25/DEN/00000'
    if (strength(f.password) < 3) er.password = 'Use 8+ characters mixing letters, numbers and symbols'
    if (f.password !== f.confirm) er.confirm = 'Passwords don’t match'
    if (!f.code.trim()) er.code = 'Enter the class code from your class admin'
    if (!f.terms) er.terms = 'Accept the terms to continue'
    setErrs(er); if (Object.keys(er).length) return
    setBusy(true)
    const { error: fnErr } = await supabase.functions.invoke('register', {
      body: { full_name: f.name.trim(), matric_no: matric, invite_code: f.code.trim().toUpperCase(), password: f.password },
    })
    if (fnErr) {
      let info = {}
      try { info = await fnErr.context.json() } catch { /* network error */ }
      setBusy(false)
      if (info.field) return setErrs({ [info.field]: info.error })
      return setMsg(info.error || 'Couldn’t reach Elitus. Check your connection and try again.')
    }
    const { error } = await supabase.auth.signInWithPassword({ email: matricToLogin(matric), password: f.password })
    setBusy(false)
    if (error) return setMsg(friendly(error.message))
    nav('/pending', { replace: true })
  }
  return (
    <Shell title="Create your account" sub="For MBBS and Dentistry students of our class. One account per matric number." footer={<>Already have an account? <Link to="/login" className="font-semibold text-ink">Sign in</Link></>}>
      <Alert>{msg}</Alert>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input id="name" label="Full name" value={f.name} onChange={set('name')} error={errs.name} autoComplete="name" />
        <div>
          <Input id="matric" label="Matric number" value={f.matric} onChange={set('matric')} error={errs.matric} placeholder="CLS/25/MBB/00000" autoCapitalize="characters" autoComplete="username" />
          {!errs.matric && MATRIC_RE.test(matric) && <p className="mt-1.5 text-xs text-muted">{programmeOf(matric)}</p>}
        </div>
        <PasswordField id="password" label="Password" value={f.password} onChange={set('password')} error={errs.password} meter />
        <PasswordField id="confirm" label="Confirm password" value={f.confirm} onChange={set('confirm')} error={errs.confirm} />
        <Input id="code" label="Class code" value={f.code} onChange={set('code')} error={errs.code} placeholder="From your class admin" autoCapitalize="characters" />
        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" checked={f.terms} onChange={set('terms')} className="mt-0.5 h-4 w-4 accent-[#C7F000]" />
          <span>I accept the <Link to="/legal" className="font-semibold underline">terms and privacy policy</Link>{errs.terms && <span className="block text-xs text-danger">{errs.terms}</span>}</span>
        </label>
        <Button type="submit" loading={busy} className="w-full">Create account</Button>
      </form>
    </Shell>
  )
}

export function Login() {
  const nav = useNavigate()
  const [matric, setMatric] = useState(''); const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const m = normalizeMatric(matric)
    if (!MATRIC_RE.test(m)) return setMsg('Enter your matric number, e.g. CLS/25/MBB/00000.')
    if (!password) return setMsg('Enter your password.')
    setBusy(true); setMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email: matricToLogin(m), password })
    setBusy(false)
    if (error) return setMsg(friendly(error.message))
    nav('/', { replace: true })
  }
  return (
    <Shell title="Welcome back" sub="Sign in with your matric number." footer={<>New here? <Link to="/register" className="font-semibold text-ink">Create an account</Link></>}>
      <Alert>{msg}</Alert>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input id="matric" label="Matric number" value={matric} onChange={e => setMatric(e.target.value)} placeholder="CLS/25/MBB/00000" autoCapitalize="characters" autoComplete="username" />
        <PasswordField id="password" label="Password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
        <div className="text-right"><Link to="/forgot" className="text-sm font-medium text-muted hover:text-ink">Forgot password?</Link></div>
        <Button type="submit" loading={busy} className="w-full">Sign in</Button>
      </form>
    </Shell>
  )
}

export function Forgot() {
  return (
    <Shell title="Forgot your password?" sub="Accounts use matric numbers, so resets go through your class admin." footer={<Link to="/login" className="font-semibold text-ink">Back to sign in</Link>}>
      <p className="text-sm text-muted">Message a class admin with your full name and matric number. They’ll set a temporary password you can change after signing in.</p>
    </Shell>
  )
}

export function Reset() {
  const { session, setRecovery } = useAuth(); const nav = useNavigate()
  const [p, setP] = useState(''); const [c, setC] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  if (!session) return <Shell title="Link expired" sub="This reset link is invalid or has expired."><Link to="/forgot"><Button className="w-full">Request a new link</Button></Link></Shell>
  async function submit(e) {
    e.preventDefault()
    if (strength(p) < 3) return setMsg('Use 8+ characters mixing letters, numbers and symbols.')
    if (p !== c) return setMsg('Passwords don’t match.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: p })
    setBusy(false)
    if (error) return setMsg(friendly(error.message))
    setRecovery(false); nav('/', { replace: true })
  }
  return (
    <Shell title="Choose a new password">
      <Alert>{msg}</Alert>
      <form onSubmit={submit} noValidate className="space-y-4">
        <PasswordField id="p" label="New password" value={p} onChange={e => setP(e.target.value)} meter />
        <PasswordField id="c" label="Confirm new password" value={c} onChange={e => setC(e.target.value)} />
        <Button type="submit" loading={busy} className="w-full">Save new password</Button>
      </form>
    </Shell>
  )
}

export function CheckEmail() {
  const email = useLocation().state?.email
  const [note, setNote] = useState(''); const [busy, setBusy] = useState(false)
  async function resend() {
    setBusy(true)
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/pending` } })
    setBusy(false); setNote(error ? friendly(error.message) : 'Sent again. Check your spam folder too.')
  }
  return (
    <Shell title="Check your email" footer={<Link to="/login" className="font-semibold text-ink">Back to sign in</Link>}>
      <MailCheck className="mb-4 h-10 w-10" />
      <p className="text-sm text-muted">We sent a confirmation link to <b className="text-ink">{email || 'your email'}</b>. Open it to verify your account.</p>
      {email && <Button variant="outline" loading={busy} onClick={resend} className="mt-6 w-full">Resend email</Button>}
      {note && <p className="mt-3 text-center text-sm text-muted">{note}</p>}
    </Shell>
  )
}

export function Pending() {
  const { session, profile, refreshProfile, signOut, loading } = useAuth()
  const [busy, setBusy] = useState(false)
  if (loading) return null
  if (!session) return <Navigate to="/login" replace />
  if (profile?.status === 'approved') return <Navigate to="/" replace />
  const suspended = profile?.status === 'suspended'
  return (
    <Shell title={suspended ? 'Account suspended' : 'Waiting for approval'}>
      <Hourglass className="mb-4 h-10 w-10" />
      <p className="text-sm text-muted">{suspended ? 'Your account has been suspended. Contact your class admin.' : `Thanks, ${profile?.full_name?.split(' ')[0] || 'there'}. A class admin will confirm you belong to our class. This page updates once you’re approved.`}</p>
      <div className="mt-6 grid gap-3">
        {!suspended && <Button loading={busy} onClick={async () => { setBusy(true); await refreshProfile(); setBusy(false) }}>Check again</Button>}
        <Button variant="outline" onClick={signOut}>Sign out</Button>
      </div>
    </Shell>
  )
}

const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L']
export function Onboarding() {
  const { profile, user, refreshProfile } = useAuth()
  const [level, setLevel] = useState(profile?.level || '100L'); const [bio, setBio] = useState(''); const [interests, setInterests] = useState('')
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  if (profile?.onboarded) return <Navigate to="/" replace />
  async function save(e) {
    e.preventDefault(); setBusy(true)
    const { error } = await supabase.from('profiles').update({
      level, bio: bio.trim() || null, onboarded: true,
      interests: interests.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8),
    }).eq('id', user.id)
    if (error) { setBusy(false); return setMsg(friendly(error.message)) }
    await refreshProfile()
  }
  return (
    <Shell title={`Welcome, ${profile?.full_name?.split(' ')[0] || ''}`} sub="Set up your profile. You can change this later.">
      {profile?.programme && <p className="mb-5 text-sm"><b>{profile.matric_no}</b> · {profile.programme === 'BDS' ? 'Dentistry (BDS)' : 'Medicine (MBBS)'}</p>}
      <Alert>{msg}</Alert>
      <form onSubmit={save} className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Current level</legend>
          <div className="grid grid-cols-3 gap-2">{LEVELS.map(l => (
            <button type="button" key={l} onClick={() => setLevel(l)} aria-pressed={level === l}
              className={`h-11 rounded-ctl border text-sm font-semibold ${level === l ? 'border-lime bg-lime text-[#202321]' : 'border-line bg-surface'}`}>{l}</button>))}
          </div>
        </fieldset>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Short bio <span className="text-muted">(optional)</span></span>
          <textarea value={bio} onChange={e => setBio(e.target.value.slice(0, 300))} rows={3} className="w-full rounded-ctl border border-line bg-surface p-3.5 text-sm outline-none focus:border-ink" />
          <span className="block text-right text-xs text-muted">{bio.length}/300</span>
        </label>
        <Input id="interests" label="Study interests (optional, comma separated)" value={interests} onChange={e => setInterests(e.target.value)} placeholder="Anatomy, Cardiology" />
        <Button type="submit" loading={busy} className="w-full"><CheckCircle2 className="h-4 w-4" />Finish setup</Button>
      </form>
    </Shell>
  )
}

export function Legal() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-12 text-sm leading-relaxed">
      <Logo size={28} />
      <h1 className="mt-8 text-2xl font-bold">Terms and privacy</h1>
      <p className="mt-4">Elitus is a free, private platform for one MBBS and Dentistry class. Each matric number can hold one account, for verified class members only. Accounts must not be shared.</p>
      <p className="mt-3">Be respectful. Only upload material you have the right to share. Admins may remove content or suspend accounts that break these rules.</p>
      <p className="mt-3">Your AI tutor conversations, private documents, study records and quiz scores are visible only to you, unless you choose to join a public leaderboard. Classmates can see your name, level, bio, avatar and community posts.</p>
      <p className="mt-3">Data is stored with Supabase. You can ask an admin to delete your account and data at any time.</p>
      <Link to="/register" className="mt-8 inline-block font-semibold underline">Back to sign up</Link>
    </div>
  )
}
