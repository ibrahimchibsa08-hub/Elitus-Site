import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Moon, Sun, LogOut, Shield } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useTheme, useInstall, useLowData } from '../lib/hooks'
import { strength } from './Auth'
import { Card, Button, Input } from '../components/ui'
export default function Settings() {
  const { profile, signOut } = useAuth()
  const [theme, toggle] = useTheme()
  const inst = useInstall(); const [low, setLow] = useLowData()
  const [p, setP] = useState(''); const [c, setC] = useState(''); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false)
  async function changePw(e) {
    e.preventDefault()
    if (strength(p) < 3) return setMsg({ ok: false, text: 'Use 8+ characters mixing letters, numbers and symbols.' })
    if (p !== c) return setMsg({ ok: false, text: 'Passwords don’t match.' })
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: p })
    setBusy(false)
    if (error) return setMsg({ ok: false, text: 'Couldn’t change your password. Try again.' })
    setP(''); setC(''); setMsg({ ok: true, text: 'Password changed.' })
  }
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>
      <Card className="flex items-center justify-between">
        <div><p className="font-semibold">Appearance</p><p className="text-sm text-muted">{theme === 'dark' ? 'Dark' : 'Light'} mode</p></div>
        <Button variant="outline" onClick={toggle}>{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}Switch</Button>
      </Card>
      <Card>
        <p className="font-semibold">Install Elitus</p>
        {inst.installed ? <p className="text-sm text-muted">Elitus is installed on this device.</p>
          : inst.canPrompt ? <><p className="mb-3 text-sm text-muted">Add Elitus to your home screen for faster access and offline notes.</p><Button onClick={inst.install}>Install app</Button></>
          : <p className="text-sm text-muted">{inst.ios ? 'On iPhone: tap the Share button, then “Add to Home Screen”.' : 'Open your browser menu and choose “Install app” or “Add to Home screen”.'}</p>}
      </Card>
      <Card className="flex items-center justify-between gap-4">
        <div><p className="font-semibold">Low-data mode</p><p className="text-sm text-muted">Skips profile photos and uses lighter 3D graphics.</p></div>
        <button role="switch" aria-checked={low} aria-label="Low-data mode" onClick={() => setLow(!low)} className={`relative h-7 w-12 shrink-0 rounded-full transition ${low ? 'bg-lime' : 'bg-line'}`}><span className={`absolute top-0.5 h-6 w-6 rounded-full bg-ink transition-all ${low ? 'left-[22px]' : 'left-0.5'}`} /></button>
      </Card>
      <Card>
        <p className="font-semibold">Change password</p>
        <p className="mb-4 text-sm text-muted">Signed in as {profile.matric_no}</p>
        {msg && <p role="status" className={`mb-4 rounded-ctl px-3.5 py-2.5 text-sm ${msg.ok ? 'bg-lime/25' : 'bg-danger/10 text-danger'}`}>{msg.text}</p>}
        <form onSubmit={changePw} className="space-y-4">
          <Input id="np" type="password" label="New password" value={p} onChange={e => setP(e.target.value)} autoComplete="new-password" />
          <Input id="cp" type="password" label="Confirm new password" value={c} onChange={e => setC(e.target.value)} autoComplete="new-password" />
          <Button type="submit" loading={busy}>Change password</Button>
        </form>
      </Card>
      {profile.role === 'admin' && <Link to="/admin" className="flex h-11 items-center justify-center gap-2 rounded-ctl bg-lime text-sm font-semibold text-[#202321]"><Shield className="h-4 w-4" />Admin dashboard</Link>}
      <Button variant="outline" className="w-full" onClick={signOut}><LogOut className="h-4 w-4" />Sign out</Button>
    </div>
  )
}
