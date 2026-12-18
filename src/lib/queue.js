import { supabase } from './supabase'
// Safe actions made while offline are stored and sent when the connection returns.
const K = 'elitus-queue', ALLOWED = ['study_tasks', 'reminders']
const read = () => { try { return JSON.parse(localStorage.getItem(K) || '[]') } catch { return [] } }
export async function insertOrQueue(table, row) {
  if (!ALLOWED.includes(table)) throw new Error('not queueable')
  if (!navigator.onLine) { localStorage.setItem(K, JSON.stringify([...read(), { table, row }])); return { queued: true } }
  const { data, error } = await supabase.from(table).insert(row).select().single()
  return { data, error }
}
export async function flushQueue() {
  const q = read(); if (!q.length || !navigator.onLine) return 0
  const left = []
  for (const it of q) { const { error } = await supabase.from(it.table).insert(it.row); if (error) left.push(it) }
  localStorage.setItem(K, JSON.stringify(left)); return q.length - left.length
}
