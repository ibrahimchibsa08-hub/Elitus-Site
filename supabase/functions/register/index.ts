import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

// Public sign-up endpoint: validates input, then creates the account with the admin API.
// The service role key stays on the server.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const MATRIC = /^CLS\/\d{2}\/(MBB|DEN)\/\d{5}$/
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  let body: Record<string, unknown>
  try { body = await req.json() } catch { return json({ error: 'Invalid request' }, 400) }

  const name = String(body.full_name ?? '').trim().replace(/\s+/g, ' ').slice(0, 100)
  const matric = String(body.matric_no ?? '').toUpperCase().replace(/\s+/g, '')
  const code = String(body.invite_code ?? '').trim().toUpperCase()
  const password = String(body.password ?? '')

  if (name.split(' ').length < 2) return json({ field: 'name', error: 'Enter your first and last name' }, 400)
  if (!MATRIC.test(matric)) return json({ field: 'matric', error: 'Use the format CLS/25/MBB/00000 or CLS/25/DEN/00000' }, 400)
  if (password.length < 8 || password.length > 72) return json({ field: 'password', error: 'Password must be 8 to 72 characters' }, 400)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const [codeRes, freeRes] = await Promise.all([
    admin.rpc('check_invite_code', { p: code }),
    admin.rpc('matric_available', { p: matric }),
  ])
  if (codeRes.error || freeRes.error) return json({ error: 'Couldn’t check your details. Try again.' }, 500)
  if (!freeRes.data) return json({ field: 'matric', error: 'This matric number already has an account. Sign in instead.' }, 409)
  if (!codeRes.data) return json({ field: 'code', error: 'That class code isn’t valid' }, 400)

  const email = `${matric.toLowerCase().replaceAll('/', '-')}@matric.elitus.app`
  const { error } = await admin.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { full_name: name, matric_no: matric, invite_code: code },
  })
  if (error) {
    if (/already/i.test(error.message)) return json({ field: 'matric', error: 'This matric number already has an account. Sign in instead.' }, 409)
    console.error('createUser failed:', error.message)
    return json({ error: 'Couldn’t create the account. Try again.' }, 500)
  }
  return json({ ok: true })
})
