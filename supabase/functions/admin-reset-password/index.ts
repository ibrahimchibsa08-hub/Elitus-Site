import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

// Admin-only: sets a temporary password for a student who is locked out.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  const { data: { user } } = await admin.auth.getUser(jwt)
  if (!user) return json({ error: 'Sign in again.' }, 401)
  const { data: me } = await admin.from('profiles').select('role,status').eq('id', user.id).single()
  if (me?.role !== 'admin' || me?.status !== 'approved') return json({ error: 'Admins only.' }, 403)

  let body: { user_id?: string; password?: string }
  try { body = await req.json() } catch { return json({ error: 'Invalid request' }, 400) }
  const password = String(body.password ?? '')
  if (!body.user_id || password.length < 8 || password.length > 72) return json({ error: 'Password must be 8 to 72 characters.' }, 400)
  const { error } = await admin.auth.admin.updateUserById(body.user_id, { password })
  if (error) { console.error(error.message); return json({ error: 'Couldn’t reset the password.' }, 500) }
  return json({ ok: true })
})
