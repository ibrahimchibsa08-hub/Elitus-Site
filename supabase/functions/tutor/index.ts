import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

// Elitus AI Tutor (streaming). Secrets: NVIDIA_API_KEY (required), AI_BASE_URL, AI_MODEL, AI_DAILY_LIMIT
// Set AI_MODEL (e.g. a DeepSeek model) to override the default order below.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const KEY = Deno.env.get('NVIDIA_API_KEY')
const BASE = Deno.env.get('AI_BASE_URL') ?? 'https://integrate.api.nvidia.com/v1'
// Measured on the original key: Nemotron Ultra answers in ~2s; Kimi K3.1 Pro "thinks" for 40s+, so it is last resort.
const CANDIDATES = ['nvidia/nemotron-3-ultra-550b-a55b', 'deepseek-ai/deepseek-v3.1', 'moonshotai/kimi-k3.1-pro']
const MODELS = [Deno.env.get('AI_MODEL'), ...CANDIDATES].filter(Boolean) as string[]
const LIMIT = Number(Deno.env.get('AI_DAILY_LIMIT') ?? 40)
let working: string | null = null

const system = (p: { full_name: string; level: string; programme: string }) => `You are the Elitus AI Tutor for a ${p.level} ${p.programme === 'BDS' ? 'Dentistry (BDS)' : 'Medicine (MBBS)'} student in Nigeria named ${p.full_name.split(' ')[0]}.
Teach clearly and accurately at their level. Build step by step, use examples and short clinical correlations, and keep answers focused.
If asked to quiz or do oral practice: ask ONE question at a time, wait for the answer, say whether it is right, explain mistakes briefly, then ask the next question.
For MCQs: give the question, options A to E, and put answers with short explanations at the end.
Never invent facts, references, numbers or eponyms. If you are unsure or sources disagree, say so plainly. Mention when local curricula or textbooks may differ.
You are a study aid, not a clinician: do not give treatment advice for real patients.
Use plain text with short paragraphs; you may use **bold** and simple lists.`

const call = (model: string, messages: unknown[], max_tokens: number, stream: boolean) =>
  fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, temperature: 0.4, max_tokens, messages, stream }),
  })

async function open(messages: unknown[], max_tokens = 1500) {
  const order = working ? [working, ...MODELS.filter(m => m !== working)] : MODELS
  let last: Response | null = null
  for (const model of order) {
    const r = await call(model, messages, max_tokens, true)
    if (r.status === 404) { last = r; continue }
    if (r.ok) working = model
    return r
  }
  return last!
}
const clean = (s: string) => s.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/<think>[\s\S]*$/, '').trim()

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!KEY) return json({ error: 'The AI Tutor isn’t configured yet. An admin needs to add NVIDIA_API_KEY in Supabase.' }, 503)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const { data: { user } } = await admin.auth.getUser(jwt)
  if (!user) return json({ error: 'Sign in again to use the tutor.' }, 401)
  const { data: profile } = await admin.from('profiles').select('full_name,level,programme,status').eq('id', user.id).single()
  if (profile?.status !== 'approved') return json({ error: 'Your account isn’t approved yet.' }, 403)

  let body: { conversation_id?: string; message?: string }
  try { body = await req.json() } catch { return json({ error: 'Invalid request' }, 400) }
  const message = String(body.message ?? '').trim().slice(0, 4000)
  if (!message) return json({ error: 'Type a message first.' }, 400)

  const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0)
  const { count } = await admin.from('ai_messages').select('id', { count: 'exact', head: true })
    .eq('user_id', user.id).eq('role', 'user').gte('created_at', dayStart.toISOString())
  if ((count ?? 0) >= LIMIT) return json({ error: `You’ve used today’s ${LIMIT} tutor messages. They reset at 1:00 AM.`, remaining: 0 }, 429)

  let convId = body.conversation_id
  if (convId) {
    const { data: c } = await admin.from('ai_conversations').select('id').eq('id', convId).eq('user_id', user.id).maybeSingle()
    if (!c) return json({ error: 'Conversation not found.' }, 404)
  }
  const { data: past } = convId ? await admin.from('ai_messages').select('role,content').eq('conversation_id', convId)
    .order('created_at', { ascending: false }).limit(20) : { data: [] }

  const upstream = await open([{ role: 'system', content: system(profile) }, ...(past ?? []).reverse(), { role: 'user', content: message }])
  if (!upstream.ok) {
    console.error('AI provider error', upstream.status, await upstream.text())
    return json({ error: upstream.status === 429 ? 'The tutor is busy right now. Try again in a minute.' : 'The tutor couldn’t answer just now. Try again.' }, 502)
  }

  const enc = new TextEncoder()
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (o: unknown) => ctrl.enqueue(enc.encode(`data: ${JSON.stringify(o)}\n\n`))
      let full = '', buf = ''
      try {
        const reader = upstream.body!.getReader(); const dec = new TextDecoder()
        while (true) {
          const { done, value } = await reader.read(); if (done) break
          buf += dec.decode(value, { stream: true }); const lines = buf.split('\n'); buf = lines.pop()!
          for (const l of lines) {
            const d = l.trim().replace(/^data:\s*/, ''); if (!d || d === '[DONE]') continue
            try { const p = JSON.parse(d).choices?.[0]?.delta?.content; if (p) { full += p; send({ t: p }) } } catch { /* partial line */ }
          }
        }
        const reply = clean(full)
        if (!reply) { send({ error: 'The tutor returned an empty answer. Try rephrasing.' }); return ctrl.close() }
        if (!convId) {
          const { data: c } = await admin.from('ai_conversations').insert({ user_id: user.id, title: message.slice(0, 60) }).select('id').single()
          convId = c!.id
        }
        await admin.from('ai_messages').insert([
          { conversation_id: convId, user_id: user.id, role: 'user', content: message },
          { conversation_id: convId, user_id: user.id, role: 'assistant', content: reply },
        ])
        send({ done: true, conversation_id: convId, remaining: LIMIT - (count ?? 0) - 1 })
      } catch (e) {
        console.error('stream failed', e)
        send({ error: 'The answer was cut off. Try again.' })
      }
      ctrl.close()
    },
  })
  return new Response(stream, { headers: { ...cors, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } })
})
