import { useEffect, useState } from 'react'
import { BookOpen, Users, TrendingUp, Menu, X, Smartphone, Monitor, Download, ArrowRight } from 'lucide-react'
import { supabase, pub } from './lib/supabase'
import Gallery from './components/Gallery'

const LINKS = [['about', 'About'], ['representatives', 'Representatives'], ['gallery', 'Gallery'], ['app', 'Get the app']]
const Eyebrow = ({ children }) => <p className="text-center text-xs font-bold uppercase tracking-[.3em] text-crimson">{children}</p>
const Title = ({ children }) => <h2 className="engrave mt-3 text-center font-display text-4xl font-bold sm:text-5xl">{children}</h2>

function Nav() {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#top" className="flex items-center gap-3"><img src="/favicon.png" alt="" width="36" height="36" className="rounded-full" /><span className="engrave font-display text-sm font-bold tracking-[.12em]">ELITUS MEDICS 25</span></a>
        <nav className="hidden gap-8 text-sm font-medium text-ash md:flex">{LINKS.map(([id, l]) => <a key={id} href={`#${id}`} className="hover:text-silver">{l}</a>)}</nav>
        <button className="grid h-10 w-10 place-items-center md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      {open && <nav className="border-t border-line bg-ink px-5 py-3 md:hidden">{LINKS.map(([id, l]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="block py-3 text-silver">{l}</a>)}</nav>}
    </header>
  )
}

function Hero({ appUrl }) {
  return (
    <section id="top" className="relative overflow-hidden pb-24 pt-14 text-center">
      <div className="spot absolute inset-x-0 top-0 h-[70%]" aria-hidden="true" />
      <div className="relative mx-auto max-w-3xl px-5">
        <div className="mx-auto h-64 w-64 rounded-full shadow-[0_0_90px_#c9cbce30] sm:h-80 sm:w-80" style={{ animation: 'drift 6s ease-in-out infinite' }}>
          <img src="/class-logo.jpg" alt="The Elitus Medics 25 crest: a caduceus on a silver medallion" className="h-full w-full rounded-full object-cover" fetchpriority="high" /></div>
        <h1 className="engrave reveal mt-10 font-display text-4xl font-bold leading-tight sm:text-6xl">The Elitus Medics 25</h1>
        <p className="reveal mt-3 text-sm font-semibold uppercase tracking-[.35em] text-ash">MBBS / BDS · U25 · Bayero University Kano</p>
        <p className="reveal mx-auto mt-6 max-w-md text-lg text-silver/80">One Class. One Community. One Academic Home.</p>
        <div className="reveal mt-9 flex flex-wrap justify-center gap-3">
          <a href="#app" className="rounded-full bg-silver px-7 py-3.5 text-sm font-bold text-ink hover:bg-white">Get the app</a>
          <a href="#gallery" className="steel-border rounded-full px-7 py-3.5 text-sm font-bold hover:brightness-125">Enter the gallery</a>
        </div>
      </div>
    </section>
  )
}

function About({ text }) {
  const pillars = [[BookOpen, 'Learn', 'Shared notes, past questions, an AI tutor and quizzes in one place.'], [Users, 'Connect', 'A class community for questions, events and the moments in between.'], [TrendingUp, 'Grow', 'Study plans, progress tracking and friendly competition to keep us moving.']]
  return (
    <section id="about" className="mx-auto max-w-5xl px-5 py-24">
      <Eyebrow>About us</Eyebrow><Title>One Class. One Family.</Title>
      <div className="mx-auto mt-8 max-w-2xl space-y-4 text-center text-lg leading-relaxed text-silver/80">{(text || '').split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
      <div className="mt-14 grid gap-5 sm:grid-cols-3">{pillars.map(([I, t, d]) => (
        <div key={t} className="steel-border rounded-xl p-6 text-center"><I className="mx-auto h-7 w-7 text-silver" /><p className="mt-4 font-display text-xl font-semibold">{t}</p><p className="mt-2 text-sm text-ash">{d}</p></div>))}</div>
    </section>
  )
}

function Reps() {
  const [reps, setReps] = useState(null)
  useEffect(() => { supabase.from('representatives').select('*').order('sort').then(({ data }) => setReps(data || [])) }, [])
  return (
    <section id="representatives" className="bg-panel py-24">
      <div className="mx-auto max-w-6xl px-5">
        <Eyebrow>Leadership</Eyebrow><Title>Your Representatives</Title>
        {!reps ? <div className="mt-12 h-48 animate-pulse rounded-2xl bg-steel" /> : !reps.length
          ? <p className="mt-10 text-center text-ash">Our representatives will be announced here.</p>
          : <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{reps.map(r => (
            <article key={r.id} className="steel-border rounded-2xl p-7 text-center">
              {r.photo_path ? <img src={pub(r.photo_path)} alt={r.full_name} loading="lazy" className="mx-auto h-28 w-28 rounded-full object-cover ring-2 ring-silver/70 ring-offset-4 ring-offset-panel" />
                : <span className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-steel font-display text-3xl ring-2 ring-silver/40 ring-offset-4 ring-offset-panel">{r.full_name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>}
              <h3 className="mt-5 font-display text-xl font-semibold">{r.full_name}</h3>
              <p className="mt-1 text-sm font-bold uppercase tracking-[.18em] text-crimson">{r.role}</p>
              {r.programme && <p className="mt-1 text-xs text-ash">{r.programme === 'BDS' ? 'Dentistry (BDS)' : 'Medicine (MBBS)'}</p>}
              {r.bio && <p className="mt-3 text-sm text-silver/70">{r.bio}</p>}
            </article>))}</div>}
      </div>
    </section>
  )
}

function GetApp({ appUrl }) {
  const [tab, setTab] = useState(/iphone|ipad/i.test(navigator.userAgent) ? 'ios' : /android/i.test(navigator.userAgent) ? 'android' : 'desktop')
  const steps = { android: ['Open the Elitus app link in Chrome.', 'Tap the ⋮ menu, then “Install app” (or “Add to Home screen”).', 'Open Elitus from your home screen.'], ios: ['Open the Elitus app link in Safari.', 'Tap the Share button, then “Add to Home Screen”.', 'Open Elitus from your home screen.'], desktop: ['Open the Elitus app link in Chrome or Edge.', 'Click the install icon at the right of the address bar.', 'Elitus opens as its own window.'] }
  return (
    <section id="app" className="mx-auto max-w-4xl px-5 py-24 text-center">
      <Eyebrow>Download</Eyebrow><Title>Get the Elitus App</Title>
      <p className="mx-auto mt-4 max-w-xl text-ash">Free for every student. No store, no payment. Install it on your phone in under a minute, and sign in with your matric number and the class code.</p>
      <div className="steel-border mx-auto mt-10 max-w-xl rounded-2xl p-7 text-left">
        <div className="flex gap-2" role="tablist">{[['android', 'Android', Smartphone], ['ios', 'iPhone', Smartphone], ['desktop', 'Computer', Monitor]].map(([k, l, I]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold ${tab === k ? 'bg-silver text-ink' : 'text-ash hover:text-silver'}`}><I className="h-4 w-4" />{l}</button>))}</div>
        <ol className="mt-6 space-y-4">{steps[tab].map((s, i) => (<li key={i} className="flex gap-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-silver/40 text-sm font-bold">{i + 1}</span><span className="pt-0.5 text-silver/90">{s}</span></li>))}</ol>
        {appUrl ? <a href={appUrl} className="mt-8 flex h-12 items-center justify-center gap-2 rounded-full bg-silver font-bold text-ink hover:bg-white"><Download className="h-4 w-4" />Open Elitus<ArrowRight className="h-4 w-4" /></a>
          : <p className="mt-8 rounded-lg bg-steel p-3 text-center text-sm text-ash">The app link will appear here once the app is live.</p>}
      </div>
    </section>
  )
}

export default function App() {
  const [s, setS] = useState({})
  useEffect(() => { supabase.from('site_settings').select('*').then(({ data }) => setS(Object.fromEntries((data || []).map(r => [r.key, r.value])))) }, [])
  const appUrl = s.app_url || import.meta.env.VITE_APP_URL
  return (
    <>
      <Nav /><main><Hero appUrl={appUrl} /><About text={s.about} /><Reps /><Gallery /><GetApp appUrl={appUrl} /></main>
      <footer className="border-t border-line py-10 text-center text-sm text-ash">
        <img src="/favicon.png" alt="" width="44" height="44" className="mx-auto mb-3 rounded-full" />
        <p className="font-display tracking-[.15em]">THE ELITUS MEDICS 25</p><p className="mt-1">MBBS / BDS U25 · Bayero University Kano</p>
      </footer>
    </>
  )
}
