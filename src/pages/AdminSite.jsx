import { useRef, useState } from 'react'
import { Upload, Trash2, Eye, EyeOff, Film, Plus } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData, unwrap } from '../lib/useData'
import { uploadWithProgress, fmtSize } from '../lib/upload'
import { resizeImage, videoPoster } from '../lib/media'
import { Card, Button, Input, Select } from '../components/ui'
import { Rows, LoadError, Muted } from '../components/Panel'

const pub = (p) => (p ? supabase.storage.from('gallery').getPublicUrl(p).data.publicUrl : null)
const MAX_VIDEO = 50 * 1024 * 1024
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const clean = (n) => n.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 80) || 'Untitled'

export default function AdminSite() {
  const { profile } = useAuth(); const admin = profile.role === 'admin'
  const [tab, setTab] = useState('gallery')
  return (
    <div className="space-y-4">
      <div className="flex gap-2">{[['gallery', 'Gallery'], ...(admin ? [['reps', 'Representatives'], ['about', 'About & links']] : [])].map(([k, l]) => (
        <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`h-9 rounded-full border px-4 text-sm font-medium ${tab === k ? 'border-lime bg-lime text-[#202321]' : 'border-line bg-surface'}`}>{l}</button>))}</div>
      {tab === 'gallery' && <GalleryManager />}
      {tab === 'reps' && <Reps />}
      {tab === 'about' && <About />}
    </div>
  )
}

function GalleryManager() {
  const { user } = useAuth(); const input = useRef()
  const [hallId, setHallId] = useState(''); const [date, setDate] = useState(''); const [queue, setQueue] = useState([]); const [busy, setBusy] = useState(false); const [newHall, setNewHall] = useState('')
  const { data, loading, error, reload, setData } = useData(async () => {
    const [halls, items] = await Promise.all([supabase.from('gallery_halls').select('*').order('sort').then(unwrap), supabase.from('gallery_items').select('*').order('created_at', { ascending: false }).then(unwrap)])
    return { halls, items }
  }, [])
  const patchQ = (i, c) => setQueue(q => q.map((x, n) => n === i ? { ...x, ...c } : x))

  async function addHall(e) {
    e.preventDefault(); const name = newHall.trim(); if (!name) return
    const { data: h, error: er } = await supabase.from('gallery_halls').insert({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + uid().slice(-3), sort: data.halls.length + 1 }).select().single()
    if (!er) { setData(d => ({ ...d, halls: [...d.halls, h] })); setNewHall('') }
  }
  async function delHall(h) {
    if (!window.confirm(`Delete the hall “${h.name}”? Its photos stay in the museum but become unclassified.`)) return
    const { error: er } = await supabase.from('gallery_halls').delete().eq('id', h.id); if (!er) { setData(d => ({ ...d, halls: d.halls.filter(x => x.id !== h.id) })); if (hallId === h.id) setHallId('') }
  }
  async function upload(files) {
    if (!hallId) return window.alert('Choose a hall first, so the photos are classified.')
    const list = [...files]; setBusy(true); setQueue(list.map(f => ({ name: f.name, pct: 0, status: 'waiting' })))
    for (let i = 0; i < list.length; i++) {
      const f = list[i]
      try {
        const id = uid(); let row
        if (f.type.startsWith('image/')) {
          patchQ(i, { status: 'preparing' })
          const [full, th] = await Promise.all([resizeImage(f, 2000, .85), resizeImage(f, 600, .8)])
          patchQ(i, { status: 'uploading' })
          await uploadWithProgress('gallery', `images/${id}.jpg`, full.blob, p => patchQ(i, { pct: Math.round(p * .9) }))
          await uploadWithProgress('gallery', `thumbs/${id}.jpg`, th.blob, () => {})
          row = { kind: 'image', file_path: `images/${id}.jpg`, thumb_path: `thumbs/${id}.jpg`, width: full.w, height: full.h }
        } else if (f.type.startsWith('video/')) {
          if (f.size > MAX_VIDEO) throw new Error(`Too big (${fmtSize(f.size)}). Videos must be under 50 MB. Compress it first.`)
          patchQ(i, { status: 'preparing' }); const poster = await videoPoster(f).catch(() => null)
          patchQ(i, { status: 'uploading' })
          const ext = f.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4'
          await uploadWithProgress('gallery', `videos/${id}.${ext}`, f, p => patchQ(i, { pct: p }))
          row = { kind: 'video', file_path: `videos/${id}.${ext}`, width: poster?.w, height: poster?.h }
          if (poster) { await uploadWithProgress('gallery', `thumbs/${id}.jpg`, poster.blob, () => {}); row.thumb_path = `thumbs/${id}.jpg` }
        } else throw new Error('Use photos (JPG, PNG, WebP) or videos (MP4, WebM, MOV).')
        const { data: it, error: er } = await supabase.from('gallery_items').insert({ ...row, title: clean(f.name), hall_id: hallId, taken_on: date || null, created_by: user.id }).select().single()
        if (er) throw er
        setData(d => ({ ...d, items: [it, ...d.items] })); patchQ(i, { pct: 100, status: 'done' })
      } catch (e) { patchQ(i, { status: 'failed', msg: e.message || 'Upload failed' }) }
    }
    setBusy(false); input.current.value = ''
  }
  const save = (id, c) => { setData(d => ({ ...d, items: d.items.map(x => x.id === id ? { ...x, ...c } : x) })); supabase.from('gallery_items').update(c).eq('id', id) }
  async function del(it) {
    if (!window.confirm(`Delete “${it.title}” permanently?`)) return
    const { error: er } = await supabase.from('gallery_items').delete().eq('id', it.id)
    if (!er) { await supabase.storage.from('gallery').remove([it.file_path, it.thumb_path].filter(Boolean)); setData(d => ({ ...d, items: d.items.filter(x => x.id !== it.id) })) }
  }
  if (error) return <LoadError onRetry={reload} />
  if (loading) return <Card><Rows n={4} /></Card>
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-semibold">Halls (categories)</h2><p className="mb-3 text-sm text-muted">Each photo or video lives in one hall. Visitors browse the museum hall by hall.</p>
        <div className="mb-3 flex flex-wrap gap-2">{data.halls.map(h => (
          <span key={h.id} className="flex items-center gap-1.5 rounded-full border border-line bg-bg py-1 pl-3 pr-1.5 text-sm">{h.name}<button onClick={() => delHall(h)} aria-label={`Delete ${h.name}`} className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button></span>))}</div>
        <form onSubmit={addHall} className="flex gap-2"><input value={newHall} onChange={e => setNewHall(e.target.value)} placeholder="New hall, e.g. Sports Day" aria-label="New hall name" className="h-10 min-w-0 flex-1 rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink" />
          <button aria-label="Add hall" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321]"><Plus className="h-4 w-4" /></button></form>
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Upload photos and videos</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select id="hall" label="Hall" value={hallId} onChange={e => setHallId(e.target.value)}><option value="">Choose a hall</option>{data.halls.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}</Select>
          <Input id="gd" type="date" label="Date taken (optional)" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <label onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); !busy && upload(e.dataTransfer.files) }}
          className={`mt-4 flex cursor-pointer flex-col items-center gap-1 rounded-card border-2 border-dashed border-line p-7 text-center hover:border-ink ${busy ? 'pointer-events-none opacity-60' : ''}`}>
          <Upload className="h-6 w-6" /><span className="font-semibold">Tap to choose, or drop files here</span>
          <span className="text-xs text-muted">Select many at once. Photos are resized automatically. Videos: MP4, WebM or MOV under 50 MB each.</span>
          <input ref={input} type="file" multiple hidden accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" onChange={e => e.target.files.length && upload(e.target.files)} /></label>
        {queue.length > 0 && <ul className="mt-4 space-y-2" aria-live="polite">{queue.map((q, i) => (
          <li key={i} className="text-sm"><div className="flex justify-between gap-3"><span className="truncate">{q.name}</span><span className={q.status === 'failed' ? 'text-danger' : 'text-muted'}>{q.status === 'failed' ? 'Failed' : q.status === 'done' ? 'Done' : q.status === 'uploading' ? `${q.pct}%` : q.status}</span></div>
            {q.status === 'failed' ? <p className="text-xs text-danger">{q.msg}</p> : <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-lime transition-all" style={{ width: `${q.pct}%` }} /></div>}</li>))}</ul>}
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Museum items ({data.items.length})</h2>
        {data.items.length ? <ul className="divide-y divide-line">{data.items.map(it => (
          <li key={it.id} className="flex flex-wrap items-center gap-3 py-3">
            <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-ctl bg-bg">{it.thumb_path || it.kind === 'image' ? <img src={pub(it.thumb_path || it.file_path)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Film className="m-auto mt-4 h-5 w-5 text-muted" />}{it.kind === 'video' && <Film className="absolute bottom-1 right-1 h-3.5 w-3.5 text-white drop-shadow" />}</span>
            <div className="min-w-0 flex-1 basis-40 space-y-1.5">
              <input defaultValue={it.title} onBlur={e => e.target.value.trim() && e.target.value !== it.title && save(it.id, { title: e.target.value.trim() })} aria-label="Title" className="h-9 w-full rounded-ctl border border-line bg-surface px-2.5 text-sm font-medium outline-none focus:border-ink" />
              <select value={it.hall_id || ''} onChange={e => save(it.id, { hall_id: e.target.value || null })} aria-label="Hall" className="h-9 w-full rounded-ctl border border-line bg-surface px-2 text-xs"><option value="">Unclassified</option>{data.halls.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}</select>
            </div>
            <button onClick={() => save(it.id, { published: !it.published })} aria-label={it.published ? 'Hide from website' : 'Show on website'} className="grid h-9 w-9 place-items-center rounded-ctl border border-line hover:bg-line/60">{it.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted" />}</button>
            <button onClick={() => del(it)} aria-label="Delete" className="grid h-9 w-9 place-items-center rounded-ctl text-muted hover:bg-danger/10 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
          </li>))}</ul> : <Muted>Nothing uploaded yet.</Muted>}
      </Card>
    </div>
  )
}

function Reps() {
  const blank = { full_name: '', role: '', programme: '', bio: '', sort: '0' }
  const [f, setF] = useState(blank); const [photo, setPhoto] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const { data, loading, error, reload, setData } = useData(() => supabase.from('representatives').select('*').order('sort').then(unwrap), [])
  async function add(e) {
    e.preventDefault(); setErr('')
    if (!f.full_name.trim() || !f.role.trim()) return setErr('Add a name and a role.')
    setBusy(true)
    try {
      let photo_path = null
      if (photo) { const r = await resizeImage(photo, 700, .85); photo_path = `reps/${uid()}.jpg`; await uploadWithProgress('gallery', photo_path, r.blob, () => {}) }
      const { data: r, error: er } = await supabase.from('representatives').insert({ full_name: f.full_name.trim(), role: f.role.trim(), programme: f.programme || null, bio: f.bio.trim() || null, sort: Number(f.sort) || 0, photo_path }).select().single()
      if (er) throw er
      setData(d => [...d, r].sort((a, b) => a.sort - b.sort)); setF(blank); setPhoto(null)
    } catch { setErr('Couldn’t save. Check the photo (JPG or PNG) and try again.') }
    setBusy(false)
  }
  async function del(r) { if (!window.confirm(`Remove ${r.full_name}?`)) return; const { error: er } = await supabase.from('representatives').delete().eq('id', r.id); if (!er) { r.photo_path && supabase.storage.from('gallery').remove([r.photo_path]); setData(d => d.filter(x => x.id !== r.id)) } }
  if (error) return <LoadError onRetry={reload} />
  return (
    <div className="space-y-4">
      <Card><h2 className="mb-3 font-semibold">Add a representative</h2>
        <form onSubmit={add} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2"><Input id="rn" label="Full name" value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} /><Input id="rr" label="Role" value={f.role} onChange={e => setF({ ...f, role: e.target.value })} placeholder="e.g. Class President" /></div>
          <div className="grid gap-3 sm:grid-cols-2"><Select id="rp" label="Programme" value={f.programme} onChange={e => setF({ ...f, programme: e.target.value })}><option value="">Not shown</option><option value="MBBS">MBBS</option><option value="BDS">BDS</option></Select>
            <Input id="rs" type="number" label="Display order (1 shows first)" value={f.sort} onChange={e => setF({ ...f, sort: e.target.value })} /></div>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Short bio (optional)</span><textarea rows={2} value={f.bio} onChange={e => setF({ ...f, bio: e.target.value.slice(0, 240) })} className="w-full rounded-ctl border border-line bg-surface p-3 text-sm outline-none focus:border-ink" /></label>
          <label className="block space-y-1.5"><span className="text-sm font-medium">Photo (optional)</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setPhoto(e.target.files[0] || null)} className="block w-full text-sm" /></label>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}<Button type="submit" loading={busy}>Add representative</Button></form></Card>
      <Card>{loading ? <Rows /> : data.length ? <ul className="divide-y divide-line">{data.map(r => (
        <li key={r.id} className="flex items-center gap-3 py-3">{r.photo_path ? <img src={pub(r.photo_path)} alt="" className="h-11 w-11 rounded-full object-cover" /> : <span className="grid h-11 w-11 place-items-center rounded-full bg-lime text-sm font-bold text-[#202321]">{r.full_name[0]}</span>}
          <span className="min-w-0 flex-1 text-sm"><b className="block truncate">{r.full_name}</b><span className="text-muted">{r.role}{r.programme && ` · ${r.programme}`} · order {r.sort}</span></span>
          <button onClick={() => del(r)} aria-label="Remove" className="p-2 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button></li>))}</ul> : <Muted>No representatives added yet.</Muted>}</Card>
    </div>
  )
}

function About() {
  const { data, loading } = useData(() => supabase.from('site_settings').select('*').then(unwrap), [])
  const [about, setAbout] = useState(null); const [url, setUrl] = useState(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  if (loading) return <Card><Rows n={3} /></Card>
  const get = (k) => data.find(r => r.key === k)?.value || ''
  const a = about ?? get('about'), u = url ?? get('app_url')
  async function save() {
    setBusy(true); setMsg('')
    const { error: er } = await supabase.from('site_settings').upsert([{ key: 'about', value: a }, { key: 'app_url', value: u.trim() }])
    setBusy(false); setMsg(er ? 'Couldn’t save. Try again.' : 'Saved. The class website updates immediately.')
  }
  return (
    <Card className="space-y-4">
      <label className="block space-y-1.5"><span className="text-sm font-medium">About us (shown on the class website)</span><textarea rows={6} value={a} onChange={e => setAbout(e.target.value)} className="w-full rounded-ctl border border-line bg-surface p-3 text-sm outline-none focus:border-ink" /><span className="text-xs text-muted">Leave a blank line between paragraphs.</span></label>
      <Input id="au" label="App link (your deployed Elitus app address)" value={u} onChange={e => setUrl(e.target.value)} placeholder="https://your-app.vercel.app" />
      {msg && <p role="status" className="rounded-ctl bg-lime/25 px-3.5 py-2.5 text-sm">{msg}</p>}
      <Button onClick={save} loading={busy}>Save</Button>
    </Card>
  )
}
