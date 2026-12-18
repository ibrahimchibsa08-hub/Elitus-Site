import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { flushQueue } from '../lib/queue'
import { Shield, LogOut, Home, BookOpen, Bone, Users, User, Sparkles, CalendarCheck, ListChecks, PartyPopper, Bell, Settings, Moon, Sun, WifiOff } from 'lucide-react'
import { Logo } from './Logo'
import { useTheme, useOnline } from '../lib/hooks'
import { useAuth } from "../lib/auth"
import { useReminderAlerts } from "../lib/reminders"
export const mainNav = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/academics', label: 'Academics', icon: BookOpen },
  { to: '/anatomy', label: 'Anatomy Lab', icon: Bone },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/profile', label: 'Profile', icon: User },
]
export const moreNav = [
  { to: '/tutor', label: 'AI Tutor', icon: Sparkles },
  { to: '/study', label: 'Study Space', icon: CalendarCheck },
  { to: '/quiz', label: 'Quiz Centre', icon: ListChecks },
  { to: '/class-life', label: 'Class Life', icon: PartyPopper },
]
const side = ({ isActive }) => `flex w-full items-center gap-3 rounded-ctl px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-lime text-[#202321]' : 'text-[#C9CCCA] hover:bg-white/5 hover:text-white'}`
export default function AppShell() {
  const [theme, toggle] = useTheme()
  const online = useOnline()
  const { signOut, user, profile } = useAuth()
  useReminderAlerts(user?.id)
  useEffect(() => { flushQueue(); const f = () => flushQueue(); addEventListener('online', f); return () => removeEventListener('online', f) }, [])
  return (
    <div className="flex h-full">
      <aside className="hidden h-full w-64 shrink-0 flex-col overflow-y-auto bg-[#202321] p-4 lg:flex">
        <div className="px-2 py-3 [&_span]:!text-white"><Logo size={30} /></div>
        <nav className="mt-4 space-y-0.5">{mainNav.map(n => <NavLink key={n.to} {...n} className={side}><n.icon className="h-4 w-4" />{n.label}</NavLink>)}</nav>
        <p className="mt-5 px-3 text-xs text-[#777D79]">Study tools</p>
        <nav className="mt-2 space-y-0.5">{moreNav.map(n => <NavLink key={n.to} {...n} className={side}><n.icon className="h-4 w-4" />{n.label}</NavLink>)}</nav>
        <div className="mt-auto space-y-1 pt-4">
          {profile?.role === 'admin' && <NavLink to="/admin" className={side}><Shield className="h-4 w-4" />Admin</NavLink>}
          <NavLink to="/notifications" className={side}><Bell className="h-4 w-4" />Notifications</NavLink>
          <NavLink to="/settings" className={side}><Settings className="h-4 w-4" />Settings</NavLink>
          <button onClick={toggle} className={side({})}>{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
          <button onClick={signOut} className={side({})}><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/90 px-4 pb-3 backdrop-blur lg:hidden" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 12px)' }}>
          <Logo size={26} />
          <div className="flex gap-1">
            <button onClick={toggle} aria-label="Toggle theme" className="grid h-10 w-10 place-items-center rounded-ctl hover:bg-line/60">{theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
            <NavLink to="/settings" aria-label="Settings" className="grid h-10 w-10 place-items-center rounded-ctl hover:bg-line/60"><Settings className="h-5 w-5" /></NavLink>
            <NavLink to="/notifications" aria-label="Notifications" className="grid h-10 w-10 place-items-center rounded-ctl hover:bg-line/60"><Bell className="h-5 w-5" /></NavLink>
          </div>
        </header>
        {!online && <div className="flex items-center justify-center gap-2 bg-ink px-4 py-2 text-xs font-medium text-bg"><WifiOff className="h-3.5 w-3.5" />You’re offline. Changes will sync when you reconnect. <NavLink to="/offline" className="underline">Saved files</NavLink></div>}
        <main className="flex-1 overflow-y-auto px-4 pb-28 pt-5 lg:px-10 lg:pb-10 lg:pt-8"><Outlet /></main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {mainNav.map(n => (
          <NavLink key={n.to} {...n} className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-ink' : 'text-muted'}`}>
            {({ isActive }) => (<><span className={`grid h-7 w-12 place-items-center rounded-full ${isActive ? 'bg-lime text-[#202321]' : ''}`}><n.icon className="h-[18px] w-[18px]" /></span>{n.label.replace(' Lab', '')}</>)}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
