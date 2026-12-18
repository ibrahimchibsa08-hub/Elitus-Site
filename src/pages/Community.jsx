import { useEffect, useState } from 'react'
import { Heart, MessageCircle, Flag, Trash2, EyeOff, Search, Users, Send } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useData, unwrap } from '../lib/useData'
import { Avatar } from './Profile'
import { Card, Button, EmptyState } from '../components/ui'
import { Rows, LoadError } from '../components/Panel'

const KINDS = { post: 'Post', question: 'Question', discovery: 'Discovery', experience: 'Experience' }
const ago = (d) => { const m = Math.floor((Date.now() - new Date(d)) / 6e4); return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : new Date(d).toLocaleDateString() }
const SELECT = '*, author:profiles!posts_author_id_fkey(full_name,avatar_url,programme), comments(count), reactions(user_id)'

export default function Community() {
  const { user, profile } = useAuth()
  const staff = ['admin', 'moderator'].includes(profile.role)
  const [q, setQ] = useState(''); const [body, setBody] = useState(() => localStorage.getItem('elitus-draft-post') || ''); const [kind, setKind] = useState('post'); const [posting, setPosting] = useState(false)
  const { data, loading, error, reload, setData } = useData(() =>
    supabase.from('posts').select(SELECT).neq('kind', 'poll').order('created_at', { ascending: false }).limit(50).then(unwrap), [])
  useEffect(() => { localStorage.setItem('elitus-draft-post', body) }, [body])
  useEffect(() => {
    const ch = supabase.channel('posts-feed').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, (p) => { if (p.new.author_id !== user.id) reload() }).subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [reload, user.id])

  async function post(e) {
    e.preventDefault(); if (!body.trim()) return
    setPosting(true)
    const { data: p, error: er } = await supabase.from('posts').insert({ body: body.trim(), kind, author_id: user.id }).select(SELECT).single()
    setPosting(false)
    if (!er) { setData(d => [p, ...d]); setBody('') }
  }
  const patch = (id, fn) => setData(d => d.map(p => p.id === id ? fn(p) : p))
  const drop = (id) => setData(d => d.filter(p => p.id !== id))
  const shown = (data || []).filter(p => !q || p.body.toLowerCase().includes(q.toLowerCase()) || p.author?.full_name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Community</h1>
      <Card>
        <form onSubmit={post}>
          <textarea value={body} onChange={e => setBody(e.target.value.slice(0, 5000))} rows={3} placeholder="Ask a question or share something with the class" aria-label="New post" className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted" />
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-3">
            <div className="flex gap-1 overflow-x-auto">{Object.entries(KINDS).map(([k, v]) => (
              <button type="button" key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`h-8 shrink-0 rounded-full px-3 text-xs font-medium ${kind === k ? 'bg-ink text-bg' : 'bg-bg'}`}>{v}</button>))}</div>
            <Button type="submit" loading={posting} disabled={!body.trim()} className="h-9 shrink-0 px-4">Post</Button>
          </div>
        </form>
      </Card>
      <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search posts and people" aria-label="Search posts" className="h-11 w-full rounded-ctl border border-line bg-surface pl-10 pr-3 text-sm outline-none focus:border-ink" /></div>
      {error ? <LoadError onRetry={reload} /> : loading ? <Card><Rows n={4} /></Card> : shown.length
        ? shown.map(p => <Post key={p.id} p={p} me={user.id} staff={staff} patch={patch} drop={drop} />)
        : <Card><EmptyState icon={Users} title={q ? 'No matches' : 'No posts yet'} text={q ? 'Try a different word.' : 'Start the first conversation for the class.'} /></Card>}
    </div>
  )
}

function Post({ p, me, staff, patch, drop }) {
  const liked = p.reactions.some(r => r.user_id === me)
  const [open, setOpen] = useState(false); const [reported, setReported] = useState(false)
  async function like() {
    patch(p.id, x => ({ ...x, reactions: liked ? x.reactions.filter(r => r.user_id !== me) : [...x.reactions, { user_id: me }] }))
    liked ? await supabase.from('reactions').delete().match({ post_id: p.id, user_id: me })
      : await supabase.from('reactions').insert({ post_id: p.id, user_id: me })
  }
  async function report() {
    if (!window.confirm('Report this post to the class admins?')) return
    const { error } = await supabase.from('reports').insert({ post_id: p.id, reporter_id: me, reason: 'Reported from feed' })
    if (!error) setReported(true)
  }
  async function hide() { const { error } = await supabase.from('posts').update({ is_hidden: true }).eq('id', p.id); if (!error) drop(p.id) }
  async function del() { if (!window.confirm('Delete this post?')) return; const { error } = await supabase.from('posts').delete().eq('id', p.id); if (!error) drop(p.id) }
  const act = 'flex h-9 items-center gap-1.5 rounded-ctl px-2.5 text-xs font-medium text-muted hover:bg-line/50 hover:text-ink'
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Avatar profile={p.author} size={38} />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.author?.full_name}</p>
          <p className="text-xs text-muted">{ago(p.created_at)} · {KINDS[p.kind] || 'Post'}{p.is_hidden && ' · Hidden'}</p></div>
      </div>
      <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed">{p.body}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-2">
        <button onClick={like} aria-pressed={liked} className={act}><Heart className={`h-4 w-4 ${liked ? 'fill-danger text-danger' : ''}`} />{p.reactions.length}</button>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className={act}><MessageCircle className="h-4 w-4" />{p.comments[0]?.count ?? 0}</button>
        <span className="flex-1" />
        {p.author_id !== me && <button onClick={report} disabled={reported} className={act}><Flag className="h-4 w-4" />{reported ? 'Reported' : 'Report'}</button>}
        {staff && p.author_id !== me && !p.is_hidden && <button onClick={hide} className={act}><EyeOff className="h-4 w-4" />Hide</button>}
        {(p.author_id === me || staff) && <button onClick={del} aria-label="Delete post" className={act}><Trash2 className="h-4 w-4" /></button>}
      </div>
      {open && <Comments postId={p.id} me={me} staff={staff} onCount={(n) => patch(p.id, x => ({ ...x, comments: [{ count: n }] }))} />}
    </Card>
  )
}

function Comments({ postId, me, staff, onCount }) {
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false)
  const { data, loading, setData } = useData(() => supabase.from('comments')
    .select('*, author:profiles!comments_author_id_fkey(full_name,avatar_url)').eq('post_id', postId).order('created_at').then(unwrap), [postId])
  async function send(e) {
    e.preventDefault(); if (!text.trim()) return
    setBusy(true)
    const { data: c, error } = await supabase.from('comments').insert({ post_id: postId, author_id: me, body: text.trim() })
      .select('*, author:profiles!comments_author_id_fkey(full_name,avatar_url)').single()
    setBusy(false)
    if (!error) { setData(d => { onCount(d.length + 1); return [...d, c] }); setText('') }
  }
  async function del(id) { const { error } = await supabase.from('comments').delete().eq('id', id); if (!error) setData(d => { onCount(d.length - 1); return d.filter(c => c.id !== id) }) }
  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      {loading ? <Rows n={2} /> : data.map(c => (
        <div key={c.id} className="flex gap-2.5"><Avatar profile={c.author} size={28} />
          <div className="min-w-0 flex-1 rounded-ctl bg-bg px-3 py-2"><p className="text-xs font-semibold">{c.author?.full_name} <span className="font-normal text-muted">· {ago(c.created_at)}</span></p>
            <p className="whitespace-pre-wrap text-sm">{c.body}</p></div>
          {(c.author_id === me || staff) && <button onClick={() => del(c.id)} aria-label="Delete comment" className="self-start p-1 text-muted hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button>}
        </div>))}
      <form onSubmit={send} className="flex gap-2">
        <input value={text} onChange={e => setText(e.target.value.slice(0, 2000))} placeholder="Write a reply" aria-label="Reply" className="h-10 min-w-0 flex-1 rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink" />
        <button disabled={busy || !text.trim()} aria-label="Send reply" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321] disabled:opacity-50"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  )
}
