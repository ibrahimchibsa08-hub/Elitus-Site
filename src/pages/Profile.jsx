import { useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Card, Button, Input } from '../components/ui'
import { isLowData } from '../lib/hooks'

const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L']
export function Avatar({ profile, size = 80 }) {
  return profile?.avatar_url && !isLowData()
    ? <img src={profile.avatar_url} alt="" loading="lazy" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="grid place-items-center rounded-full bg-lime font-bold text-[#202321]" style={{ width: size, height: size, fontSize: size / 2.6 }}>{profile?.full_name?.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
}
export default function Profile() {
  const { profile, user, refreshProfile } = useAuth()
  const [f, setF] = useState({ level: profile.level, bio: profile.bio || '', interests: (profile.interests || []).join(', '), birthday: profile.public_birthday || '' })
  const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false); const [uploading, setUploading] = useState(false)
  const file = useRef()

  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg(null)
    const { error } = await supabase.from('profiles').update({
      level: f.level, bio: f.bio.trim() || null, public_birthday: f.birthday || null,
      interests: f.interests.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8),
    }).eq('id', user.id)
    setBusy(false)
    if (error) return setMsg({ ok: false, text: 'Couldn’t save your profile. Try again.' })
    await refreshProfile(); setMsg({ ok: true, text: 'Profile saved.' })
  }
  async function upload(e) {
    const img = e.target.files?.[0]; if (!img) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(img.type)) return setMsg({ ok: false, text: 'Use a PNG, JPG or WebP image.' })
    if (img.size > 2 * 1024 * 1024) return setMsg({ ok: false, text: 'Images must be under 2 MB.' })
    setUploading(true); setMsg(null)
    const path = `${user.id}/avatar-${Date.now()}.${img.type.split('/')[1]}`
    const { error } = await supabase.storage.from('avatars').upload(path, img, { upsert: true })
    if (!error) {
      const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
      await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id)
      await refreshProfile()
    }
    setUploading(false)
    setMsg(error ? { ok: false, text: 'Upload failed. Try again.' } : { ok: true, text: 'Photo updated.' })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Card className="flex items-center gap-5">
        <div className="relative">
          <Avatar profile={profile} />
          <button onClick={() => file.current.click()} disabled={uploading} aria-label="Change photo" className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border border-line bg-surface"><Camera className={`h-4 w-4 ${uploading ? 'animate-pulse' : ''}`} /></button>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={upload} />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{profile.full_name}</h1>
          <p className="text-sm text-muted">{profile.matric_no} · {profile.programme === 'BDS' ? 'Dentistry' : 'Medicine'} · {profile.level}</p>
          {profile.role !== 'student' && <span className="mt-1.5 inline-block rounded-full bg-lime px-2.5 py-0.5 text-xs font-semibold capitalize text-[#202321]">{profile.role}</span>}
        </div>
      </Card>
      {msg && <p role="status" className={`rounded-ctl px-3.5 py-2.5 text-sm ${msg.ok ? 'bg-lime/25' : 'bg-danger/10 text-danger'}`}>{msg.text}</p>}
      <Card>
        <form onSubmit={save} className="space-y-4">
          <fieldset><legend className="mb-2 text-sm font-medium">Level</legend>
            <div className="grid grid-cols-6 gap-1.5">{LEVELS.map(l => (
              <button type="button" key={l} onClick={() => setF({ ...f, level: l })} aria-pressed={f.level === l}
                className={`h-10 rounded-ctl border text-xs font-semibold ${f.level === l ? 'border-lime bg-lime text-[#202321]' : 'border-line'}`}>{l}</button>))}</div>
          </fieldset>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Bio</span>
            <textarea rows={3} value={f.bio} onChange={e => setF({ ...f, bio: e.target.value.slice(0, 300) })} className="w-full rounded-ctl border border-line bg-surface p-3.5 text-sm outline-none focus:border-ink" /></label>
          <Input id="interests" label="Study interests (comma separated)" value={f.interests} onChange={e => setF({ ...f, interests: e.target.value })} />
          <div>
            <Input id="bday" type="date" label="Birthday on the class birthday wall (optional)" value={f.birthday} onChange={e => setF({ ...f, birthday: e.target.value })} />
            <p className="mt-1.5 text-xs text-muted">Leave empty to keep your birthday private.</p>
          </div>
          <Button type="submit" loading={busy}>Save profile</Button>
        </form>
      </Card>
      <p className="text-center text-xs text-muted">Your quiz scores, study records and AI chats are private to you.</p>
    </div>
  )
}
