import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'
const Ctx = createContext(null)
export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(undefined)
  const [recovery, setRecovery] = useState(false)
  const loadProfile = useCallback(async (s) => {
    if (!s) return setProfile(null)
    const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle()
    setProfile(data)
  }, [])
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => { await loadProfile(data.session); setSession(data.session) })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_IN') setProfile(undefined)
      setSession(s)
      setTimeout(() => loadProfile(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])
  const value = {
    session, user: session?.user, profile, recovery, setRecovery,
    loading: session === undefined || (!!session && profile === undefined),
    refreshProfile: () => loadProfile(session),
    signOut: () => supabase.auth.signOut(),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useAuth = () => useContext(Ctx)
