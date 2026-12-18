import { useMemo, useState } from 'react'
import { BookOpen, Search, Upload, FileText, Presentation, Image as Img, Check, X, Trash2, ExternalLink, Download, CheckCircle2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData, unwrap } from '../lib/useData'
import { saveOffline, removeOffline, offlineUrl, savedIds } from '../lib/offlineFiles'
import { uploadWithProgress, safeName, fmtSize } from '../lib/upload'
import { Card, Button, Input, Modal, Select, EmptyState } from '../components/ui'
import { Rows, LoadError } from '../components/Panel'

const KINDS = { notes: 'Notes', pdf: 'PDF', slides: 'Slides', past_questions: 'Past questions', manual: 'Practical manual', other: 'Other' }
const TYPES = ['application/pdf', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg']
const MAX = 50 * 1024 * 1024
const icon = (m = '') => m.includes('presentation') || m.includes('powerpoint') ? Presentation : m.startsWith('image') ? Img : FileText

export default function Academics() {
  const { user, profile } = useAuth()
  const staff = ['admin', 'moderator'].includes(profile.role)
  const [saved, setSaved] = useState(() => new Set(savedIds())); const [note, setNote] = useState('')
  const [subject, setSubject] = useState('all'); const [q, setQ] = useState(''); const [open, setOpen] = useState(false)
  const { data, loading, error, reload, setData } = useData(async () => {
    const [subjects, resources] = await Promise.all([
      supabase.from('subjects').select('*').order('name').then(unwrap),
      supabase.from('resources').select('*, uploader:profiles!resources_uploaded_by_fkey(full_name)').order('created_at', { ascending: false }).then(unwrap),
    ])
    return { subjects, resources }
  }, [])
  const list = useMemo(() => (data?.resources || []).filter(r =>
    (subject === 'all' || r.subject_id === subject) &&
    (!q || `${r.title} ${r.topic || ''}`.toLowerCase().includes(q.toLowerCase()))), [data, subject, q])
  const pending = staff ? list.filter(r => r.status === 'pending') : []
  const shown = list.filter(r => !staff || r.status !== 'pending')

  async function openFile(r) {
    const w = window.open('', '_blank')
    if (saved.has(r.id) || !navigator.onLine) { const u = await offlineUrl(r.id); if (u && w) { w.location.href = u; return } }
    const { data: s, error: e } = await supabase.storage.from('resources').createSignedUrl(r.file_path, 3600)
    if (!e && w) w.location.href = s.signedUrl; else { w?.close(); setNote('Couldn’t open that file. Check your connection.') }
  }
  async function toggleOffline(r) {
    try {
      if (saved.has(r.id)) { await removeOffline(r.id); setSaved(s => { const n = new Set(s); n.delete(r.id); return n }); return setNote('Removed from offline.') }
      setNote('Saving…')
      const { data: s, error: e } = await supabase.storage.from('resources').createSignedUrl(r.file_path, 600); if (e) throw e
      await saveOffline(r, s.signedUrl); setSaved(x => new Set(x).add(r.id)); setNote(`Saved “${r.title}” for offline use.`)
    } catch { setNote('Couldn’t save that file. Check your connection and storage space.') }
  }
  async function review(r, status) {
    const { error: e } = await supabase.from('resources').update({ status, reviewed_by: user.id, reviewed_at: new Date().toISOString() }).eq('id', r.id)
    if (!e) setData(d => ({ ...d, resources: d.resources.map(x => x.id === r.id ? { ...x, status } : x) }))
  }
  async function remove(r) {
    if (!window.confirm(`Delete “${r.title}”?`)) return
    const { error: e } = await supabase.from('resources').delete().eq('id', r.id)
    if (!e) { await supabase.storage.from('resources').remove([r.file_path]); setData(d => ({ ...d, resources: d.resources.filter(x => x.id !== r.id) })) }
  }

  const Item = ({ r }) => { const I = icon(r.mime); return (
    <li className="flex items-center gap-3 py-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-ctl bg-bg"><I className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{r.title}</p>
        <p className="truncate text-xs text-muted">{KINDS[r.kind]}{r.topic && ` · ${r.topic}`} · {fmtSize(r.file_size)} · {r.uploader?.full_name}</p>
        {r.status !== 'approved' && <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.status === 'pending' ? 'bg-lime/30' : 'bg-danger/10 text-danger'}`}>{r.status === 'pending' ? 'Awaiting approval' : 'Rejected'}</span>}
      </div>
      <button onClick={() => toggleOffline(r)} aria-label={saved.has(r.id) ? 'Remove offline copy' : 'Save for offline'} className="grid h-9 w-9 place-items-center rounded-ctl hover:bg-line/60">{saved.has(r.id) ? <CheckCircle2 className="h-4 w-4 fill-lime" /> : <Download className="h-4 w-4" />}</button>
      <button onClick={() => openFile(r)} aria-label="Open" className="grid h-9 w-9 place-items-center rounded-ctl hover:bg-line/60"><ExternalLink className="h-4 w-4" /></button>
      {staff && r.status === 'pending' && <>
        <button onClick={() => review(r, 'approved')} aria-label="Approve" className="grid h-9 w-9 place-items-center rounded-ctl bg-lime text-[#202321]"><Check className="h-4 w-4" /></button>
        <button onClick={() => review(r, 'rejected')} aria-label="Reject" className="grid h-9 w-9 place-items-center rounded-ctl hover:bg-danger/10"><X className="h-4 w-4" /></button></>}
      {(staff || (r.uploaded_by === user.id && r.status === 'pending')) &&
        <button onClick={() => remove(r)} aria-label="Delete" className="grid h-9 w-9 place-items-center rounded-ctl text-muted hover:bg-danger/10 hover:text-danger"><Trash2 className="h-4 w-4" /></button>}
    </li>) }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Academics</h1>
        <Button onClick={() => setOpen(true)}><Upload className="h-4 w-4" />Upload</Button>
      </div>
      <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search notes, slides, past questions" aria-label="Search resources" className="h-11 w-full rounded-ctl border border-line bg-surface pl-10 pr-3 text-sm outline-none focus:border-ink" /></div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
        {[{ id: 'all', name: 'All subjects' }, ...(data?.subjects || [])].map(s => (
          <button key={s.id} onClick={() => setSubject(s.id)} aria-pressed={subject === s.id} className={`h-9 shrink-0 rounded-full border px-4 text-sm font-medium ${subject === s.id ? 'border-ink bg-ink text-bg' : 'border-line bg-surface'}`}>{s.name}</button>))}
      </div>
      {note && <p role="status" className="rounded-ctl bg-lime/25 px-3.5 py-2.5 text-sm">{note}</p>}
      {error ? <LoadError onRetry={reload} /> : loading ? <Card><Rows n={5} /></Card> : <>
        {pending.length > 0 && <Card className="border-lime"><h2 className="font-semibold">Waiting for approval ({pending.length})</h2><ul className="divide-y divide-line">{pending.map(r => <Item key={r.id} r={r} />)}</ul></Card>}
        <Card className="py-2">{shown.length ? <ul className="divide-y divide-line">{shown.map(r => <Item key={r.id} r={r} />)}</ul>
          : <EmptyState icon={BookOpen} title={q ? 'No matches' : 'No materials yet'} text={q ? 'Try another word or subject.' : 'Upload notes, slides or past questions for the class.'} action={!q && <Button onClick={() => setOpen(true)}>Upload a file</Button>} />}</Card>
      </>}
      <UploadModal open={open} onClose={() => setOpen(false)} subjects={data?.subjects || []} userId={user.id}
        onDone={(r) => { setData(d => ({ ...d, resources: [{ ...r, uploader: { full_name: profile.full_name } }, ...d.resources] })); setOpen(false) }} />
    </div>
  )
}

function UploadModal({ open, onClose, subjects, userId, onDone }) {
  const [f, setF] = useState({ title: '', subject_id: '', topic: '', kind: 'notes' }); const [file, setFile] = useState(null)
  const [pct, setPct] = useState(null); const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  function pick(e) {
    const x = e.target.files?.[0]; setErr('')
    if (!x) return
    if (!TYPES.includes(x.type)) return setErr('Use PDF, PowerPoint, Word, PNG or JPG files.')
    if (x.size > MAX) return setErr('Files must be under 50 MB.')
    setFile(x); if (!f.title) setF({ ...f, title: x.name.replace(/\.[^.]+$/, '') })
  }
  async function submit(e) {
    e.preventDefault()
    if (!file || !f.title.trim() || !f.subject_id) return setErr('Choose a file, a subject and a title.')
    setErr(''); setPct(0)
    const path = `${userId}/${Date.now()}-${safeName(file.name)}`
    try {
      await uploadWithProgress('resources', path, file, setPct)
      const { data, error } = await supabase.from('resources').insert({ ...f, title: f.title.trim(), topic: f.topic.trim() || null, file_path: path, file_size: file.size, mime: file.type, uploaded_by: userId }).select().single()
      if (error) { await supabase.storage.from('resources').remove([path]); throw error }
      setFile(null); setF({ title: '', subject_id: '', topic: '', kind: 'notes' }); setPct(null); onDone(data)
    } catch (x) { setPct(null); setErr(x.message || 'Upload failed. Try again.') }
  }
  return (
    <Modal open={open} onClose={pct === null ? onClose : () => {}} title="Upload material">
      <form onSubmit={submit} className="space-y-4">
        <label className="flex cursor-pointer flex-col items-center gap-1 rounded-card border-2 border-dashed border-line p-5 text-center text-sm hover:border-ink">
          <Upload className="h-5 w-5" /><span className="font-semibold">{file ? file.name : 'Choose a file'}</span>
          <span className="text-xs text-muted">{file ? fmtSize(file.size) : 'PDF, PowerPoint, Word or image, up to 50 MB'}</span>
          <input type="file" hidden accept={TYPES.join(',')} onChange={pick} /></label>
        <Input id="title" label="Title" value={f.title} onChange={set('title')} />
        <div className="grid grid-cols-2 gap-3">
          <Select id="subject" label="Subject" value={f.subject_id} onChange={set('subject_id')}><option value="">Choose</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          <Select id="kind" label="Type" value={f.kind} onChange={set('kind')}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        </div>
        <Input id="topic" label="Topic (optional)" value={f.topic} onChange={set('topic')} placeholder="e.g. Upper limb" />
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
        {pct !== null && <div aria-live="polite"><div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-lime transition-all" style={{ width: `${pct}%` }} /></div><p className="mt-1 text-xs text-muted">Uploading… {pct}%</p></div>}
        <Button type="submit" loading={pct !== null} className="w-full">Upload for approval</Button>
        <p className="text-center text-xs text-muted">An admin reviews uploads before the class can see them.</p>
      </form>
    </Modal>
  )
}
