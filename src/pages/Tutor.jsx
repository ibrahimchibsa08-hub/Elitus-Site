import { Fragment, useEffect, useRef, useState } from 'react'
import { Sparkles, Send, Mic, MicOff, Volume2, Square, Plus, History, Trash2, WifiOff } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useOnline } from '../lib/hooks'
import { useData, unwrap } from '../lib/useData'
import { Card, Modal } from '../components/ui'

const STARTERS = ['Explain the cardiac cycle step by step', 'Quiz me on the brachial plexus, one question at a time', 'Give me 5 MCQs on glycolysis', 'Teach me the layers of the scalp with a clinical correlation']
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
// Minimal formatting: **bold** and line breaks.
const Rich = ({ text }) => <>{text.split(/(\*\*[^*]+\*\*)/g).map((s, i) => s.startsWith('**') ? <strong key={i}>{s.slice(2, -2)}</strong> : <Fragment key={i}>{s}</Fragment>)}</>

export default function Tutor() {
  const { profile } = useAuth(); const online = useOnline()
  const [active, setActive] = useState(null); const [msgs, setMsgs] = useState([])
  const [input, setInput] = useState(() => localStorage.getItem('elitus-draft-tutor') || ''); const [sending, setSending] = useState(false); const [err, setErr] = useState('')
  const [remaining, setRemaining] = useState(null); const [showHistory, setShowHistory] = useState(false)
  const [listening, setListening] = useState(false); const [speaking, setSpeaking] = useState(null)
  const end = useRef(); const rec = useRef()
  const convs = useData(() => supabase.from('ai_conversations').select('id,title,created_at').order('created_at', { ascending: false }).limit(30).then(unwrap), [])

  useEffect(() => { localStorage.setItem('elitus-draft-tutor', input) }, [input])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, sending])
  useEffect(() => () => speechSynthesis?.cancel(), [])

  async function open(id) {
    setShowHistory(false); setActive(id); setErr(''); setMsgs([])
    const { data } = await supabase.from('ai_messages').select('id,role,content').eq('conversation_id', id).order('created_at')
    setMsgs(data || [])
  }
  function fresh() { setActive(null); setMsgs([]); setErr(''); setShowHistory(false) }
  async function remove(id) {
    if (!window.confirm('Delete this conversation?')) return
    await supabase.from('ai_conversations').delete().eq('id', id)
    convs.setData(d => d.filter(c => c.id !== id)); if (active === id) fresh()
  }

  async function send(text = input) {
    const message = text.trim(); if (!message || sending) return
    setInput(''); setErr(''); setSending(true)
    const aid = `a${Date.now()}`
    setMsgs(m => [...m, { id: `u${Date.now()}`, role: 'user', content: message }])
    const fail = (text) => { setMsgs(m => m.filter(x => x.id !== aid).slice(0, -1)); setInput(message); setErr(text); setSending(false) }
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tutor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({ conversation_id: active, message }),
      })
      if (!res.ok) {
        const info = await res.json().catch(() => ({}))
        if (info.remaining === 0) setRemaining(0)
        return fail(info.error || 'The tutor couldn’t answer just now. Try again.')
      }
      const reader = res.body.getReader(); const dec = new TextDecoder()
      let buf = '', text = '', started = false
      while (true) {
        const { done, value } = await reader.read(); if (done) break
        buf += dec.decode(value, { stream: true }); const parts = buf.split('\n\n'); buf = parts.pop()
        for (const part of parts) {
          const ev = JSON.parse(part.replace(/^data:\s*/, ''))
          if (ev.error) return fail(ev.error)
          if (ev.t) {
            text += ev.t
            const shown = text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/<think>[\s\S]*$/, '').trimStart()
            if (!shown) continue
            if (!started) { started = true; setMsgs(m => [...m, { id: aid, role: 'assistant', content: shown }]) }
            else setMsgs(m => m.map(x => x.id === aid ? { ...x, content: shown } : x))
          }
          if (ev.done) { setRemaining(ev.remaining); if (!active) { setActive(ev.conversation_id); convs.reload() } }
        }
      }
      setSending(false)
    } catch { fail('Couldn’t reach the tutor. Check your connection.') }
  }

  function toggleMic() {
    if (listening) return rec.current?.stop()
    const r = new Recognition(); rec.current = r
    r.lang = 'en-NG'; r.interimResults = true
    r.onresult = (e) => setInput([...e.results].map(x => x[0].transcript).join(''))
    r.onend = () => setListening(false); r.onerror = () => setListening(false)
    r.start(); setListening(true)
  }
  function speak(m) {
    speechSynthesis.cancel()
    if (speaking === m.id) return setSpeaking(null)
    const u = new SpeechSynthesisUtterance(m.content.replace(/\*\*/g, '')); u.lang = 'en-GB'
    u.onend = () => setSpeaking(null); setSpeaking(m.id); speechSynthesis.speak(u)
  }

  const HistoryList = () => (
    <ul className="space-y-1">
      {convs.loading ? <li className="p-3 text-sm text-muted">Loading…</li> : !convs.data?.length ? <li className="p-3 text-sm text-muted">No past chats yet.</li> :
        convs.data.map(c => (
          <li key={c.id} className={`group flex items-center rounded-ctl ${active === c.id ? 'bg-lime/30' : 'hover:bg-line/50'}`}>
            <button onClick={() => open(c.id)} className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm">{c.title}</button>
            <button onClick={() => remove(c.id)} aria-label="Delete conversation" className="p-2 text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>
          </li>))}
    </ul>)

  return (
    <div className="mx-auto flex max-w-6xl gap-5">
      <aside className="hidden w-64 shrink-0 lg:block">
        <button onClick={fresh} className="mb-3 flex h-11 w-full items-center justify-center gap-2 rounded-ctl bg-lime text-sm font-semibold text-[#202321]"><Plus className="h-4 w-4" />New chat</button>
        <Card className="p-2"><HistoryList /></Card>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Sparkles className="h-5 w-5" />AI Tutor</h1>
          <div className="flex gap-1 lg:hidden">
            <button onClick={() => setShowHistory(true)} aria-label="Past chats" className="grid h-10 w-10 place-items-center rounded-ctl border border-line"><History className="h-4 w-4" /></button>
            <button onClick={fresh} aria-label="New chat" className="grid h-10 w-10 place-items-center rounded-ctl bg-lime text-[#202321]"><Plus className="h-4 w-4" /></button>
          </div>
        </div>

        {!msgs.length && !sending ? (
          <Card className="text-center">
            <p className="font-semibold">Hi {profile.full_name.split(' ')[0]}, what would you like to learn today?</p>
            <p className="mt-1 text-sm text-muted">Ask anything, get quizzed, or practise for orals. You can also talk using the mic.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">{STARTERS.map(s => (
              <button key={s} onClick={() => send(s)} disabled={!online} className="rounded-ctl border border-line p-3 text-left text-sm hover:border-ink disabled:opacity-50">{s}</button>))}</div>
          </Card>
        ) : (
          <div className="space-y-4 pb-4">
            {msgs.map(m => m.role === 'user'
              ? <div key={m.id} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-card rounded-br-md bg-ink px-4 py-2.5 text-sm text-bg">{m.content}</div>
              : <div key={m.id} className="max-w-[92%]">
                  <div className="whitespace-pre-wrap rounded-card rounded-bl-md border border-line bg-surface px-4 py-3 text-[15px] leading-relaxed"><Rich text={m.content} /></div>
                  {'speechSynthesis' in window && <button onClick={() => speak(m)} className="mt-1 flex items-center gap-1.5 px-1 text-xs font-medium text-muted hover:text-ink">
                    {speaking === m.id ? <><Square className="h-3.5 w-3.5" />Stop</> : <><Volume2 className="h-3.5 w-3.5" />Listen</>}</button>}
                </div>)}
            {sending && msgs[msgs.length - 1]?.role === 'user' && <div className="flex w-fit gap-1.5 rounded-card border border-line bg-surface px-4 py-3.5" aria-label="Tutor is thinking">
              {[0, 1, 2].map(i => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 0.15}s` }} />)}</div>}
            <div ref={end} />
          </div>
        )}

        <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+76px)] mt-4 bg-bg pt-2 lg:bottom-0 lg:pb-2">
          {err && <p role="alert" className="mb-2 rounded-ctl bg-danger/10 px-3.5 py-2 text-sm text-danger">{err}</p>}
          {!online && <p className="mb-2 flex items-center gap-2 text-sm text-muted"><WifiOff className="h-4 w-4" />The tutor needs internet. Your message will stay here.</p>}
          <form onSubmit={e => { e.preventDefault(); send() }} className="flex items-end gap-2 rounded-card border border-line bg-surface p-2">
            {Recognition && <button type="button" onClick={toggleMic} aria-label={listening ? 'Stop listening' : 'Speak'} className={`grid h-10 w-10 shrink-0 place-items-center rounded-ctl ${listening ? 'animate-pulse bg-danger text-white' : 'hover:bg-line/60'}`}>{listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}</button>}
            <textarea value={input} onChange={e => setInput(e.target.value.slice(0, 4000))} rows={1} placeholder={listening ? 'Listening…' : 'Ask your tutor'} aria-label="Message"
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 1024) { e.preventDefault(); send() } }}
              className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm outline-none" />
            <button disabled={!input.trim() || sending || !online || remaining === 0} aria-label="Send" className="grid h-10 w-10 shrink-0 place-items-center rounded-ctl bg-lime text-[#202321] disabled:opacity-40"><Send className="h-4 w-4" /></button>
          </form>
          <p className="mt-1.5 text-center text-[11px] text-muted">AI can make mistakes. Check important facts with your lecturers and textbooks.{remaining !== null && ` · ${remaining} messages left today`}</p>
        </div>
      </div>
      <Modal open={showHistory} onClose={() => setShowHistory(false)} title="Past chats"><HistoryList /></Modal>
    </div>
  )
}
