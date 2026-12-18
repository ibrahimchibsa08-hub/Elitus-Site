import { useEffect } from 'react'
import { supabase } from './supabase'
// In-app reminder alerts while Elitus is open. Background push arrives with the PWA phase.
export function useReminderAlerts(userId) {
  useEffect(() => {
    if (!userId) return
    const fired = new Set(JSON.parse(localStorage.getItem('elitus-fired') || '[]'))
    async function check() {
      const now = new Date(), from = new Date(now - 10 * 6e4)
      const { data } = await supabase.from('reminders').select('id,title,remind_at').gte('remind_at', from.toISOString()).lte('remind_at', now.toISOString())
      for (const r of data || []) {
        if (fired.has(r.id)) continue
        fired.add(r.id); localStorage.setItem('elitus-fired', JSON.stringify([...fired].slice(-200)))
        if ('Notification' in window && Notification.permission === 'granted') new Notification('Elitus reminder', { body: r.title, icon: '/icon.svg' })
        else window.alert(`Reminder: ${r.title}`)
      }
    }
    check(); const t = setInterval(check, 30000)
    return () => clearInterval(t)
  }, [userId])
}
