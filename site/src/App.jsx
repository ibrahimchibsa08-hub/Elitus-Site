import { useEffect, useState } from 'react'
import { BookOpen, Users, TrendingUp, Menu, X, Smartphone, Monitor, Download, ArrowRight } from 'lucide-react'
import { supabase, pub } from './lib/supabase'
import Gallery from './components/Gallery'

const LINKS = [['about', 'About'], ['representatives', 'Representatives'], ['gallery', 'Gallery'], ['app', 'Get the app']]

function Nav() {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#0b0c0e]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <a href="#top" className="group flex items-center gap-3.5">
          <span className="grid h-11 w-11 place-items-center rounded-full border border-[#d7bd8a]/40 p-0.5 shadow-[0_0_24px_#d7bd8a12] transition group-hover:border-[#d7bd8a]/80">
            <img src="/favicon.png" alt="" width="40" height="40" className="h-full w-full rounded-full object-cover" />
          </span>
          <span><span className="block font-display text-[11px] font-bold tracking-[.16em] text-silver sm:text-xs">ELITUS MEDICS</span><span className="mt-0.5 block text-[9px] font-semibold uppercase tracking-[.27em] text-[#d7bd8a]/75">Class of 2025</span></span>
        </a>
        <nav className="hidden items-center gap-1 md:flex">{LINKS.map(([id, l]) => <a key={id} href={`#${id}`} className="rounded-full px-4 py-2.5 text-xs font-semibold text-silver/60 transition hover:bg-white/[.05] hover:text-silver">{l}</a>)}</nav>
        <div className="flex items-center gap-3">
          <a href="#app" className="hidden items-center gap-2 rounded-full border border-[#d7bd8a]/45 bg-[#d7bd8a] px-4 py-2.5 text-xs font-bold text-[#171513] transition hover:border-[#eddbb6] hover:bg-[#eddbb6] sm:inline-flex">Get the app<ArrowRight className="h-3.5 w-3.5" /></a>
          <button className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-silver transition hover:border-white/25 hover:bg-white/[.05] md:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>
      {open && <nav className="border-t border-white/[.07] bg-[#0b0c0e] px-5 py-3 md:hidden">{LINKS.map(([id, l]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="block border-b border-white/[.06] py-3.5 text-sm font-medium text-silver/80 last:border-0">{l}</a>)}</nav>}
    </header>
  )
}

function Hero() {
  return (
    <section id="top" className="hero-grid relative isolate overflow-hidden border-b border-white/[.06]">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_72%_38%,#b89b6120,transparent_35%),radial-gradient(ellipse_at_10%_0%,#ffffff08,transparent_32%),linear-gradient(180deg,#111315_0%,#0b0c0e_100%)]" />
      <div className="mx-auto grid min-h-[650px] max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_.95fr] lg:gap-8 lg:py-28">
        <div className="relative z-10 mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
          <p className="reveal inline-flex items-center gap-3 rounded-full border border-[#d7bd8a]/20 bg-[#d7bd8a]/[.06] px-4 py-2 text-[9px] font-bold uppercase tracking-[.24em] text-[#e2d2b2] sm:text-[10px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d7bd8a] shadow-[0_0_12px_#d7bd8a]" />Bayero University Kano
          </p>
          <h1 className="engrave reveal mt-7 font-display text-4xl font-semibold leading-[1.13] tracking-[-.035em] sm:text-6xl lg:text-[4.35rem]">The Elitus<br className="hidden sm:block" /> Medics <span className="text-[#d7bd8a]">25</span></h1>
          <p className="reveal mt-5 text-[10px] font-bold uppercase tracking-[.3em] text-silver/50 sm:text-xs">MBBS / BDS <span className="mx-2 text-[#d7bd8a]/70">·</span> U25</p>
          <p className="reveal mx-auto mt-7 max-w-lg text-base leading-7 text-silver/65 sm:text-lg sm:leading-8 lg:mx-0">One Class. One Community. One Academic Home.</p>
          <div className="reveal mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
            <a href="#app" className="inline-flex items-center gap-2.5 rounded-full bg-[#d7bd8a] px-6 py-3.5 text-xs font-bold text-[#171513] shadow-[0_8px_30px_#d7bd8a20] transition hover:-translate-y-0.5 hover:bg-[#eddbb6]">Get the app<ArrowRight className="h-4 w-4" /></a>
            <a href="#gallery" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.025] px-6 py-3.5 text-xs font-semibold text-silver/85 transition hover:border-[#d7bd8a]/45 hover:bg-white/[.06]">Enter the gallery<span className="text-[#d7bd8a]">↗</span></a>
          </div>
          <div className="reveal mx-auto mt-12 flex max-w-md items-center justify-center gap-5 border-t border-white/[.08] pt-5 text-[9px] font-bold uppercase tracking-[.2em] text-white/40 sm:gap-7 lg:mx-0 lg:justify-start">
            <span>Learn</span><span className="h-1 w-1 rounded-full bg-[#d7bd8a]/70" /><span>Connect</span><span className="h-1 w-1 rounded-full bg-[#d7bd8a]/70" /><span>Grow</span>
          </div>
        </div>
        <div className="relative mx-auto flex w-full max-w-[500px] items-center justify-center lg:justify-end">
          <div className="absolute h-[min(82vw,460px)] w-[min(82vw,460px)] rounded-full border border-[#d7bd8a]/10" />
          <div className="absolute h-[min(68vw,380px)] w-[min(68vw,380px)] rounded-full border border-white/[.06]" />
          <div className="absolute h-[min(54vw,300px)] w-[min(54vw,300px)] rounded-full bg-[#d7bd8a]/[.06] blur-3xl" />
          <div className="relative w-[min(74vw,360px)] rounded-full border border-[#d7bd8a]/25 bg-gradient-to-br from-[#d7bd8a]/20 via-white/[.04] to-transparent p-2.5 shadow-[0_0_100px_#d7bd8a12] sm:w-[min(60vw,390px)]">
            <div className="rounded-full border border-white/10 bg-[#0d0e10] p-2">
              <img src="/class-logo.jpg" alt="The Elitus Medics 25 crest: a caduceus on a silver medallion" className="aspect-square w-full rounded-full object-cover" fetchpriority="high" />
            </div>
          </div>
          <div className="absolute bottom-[8%] left-[3%] rounded-2xl border border-white/10 bg-[#141618]/90 px-4 py-3 shadow-xl backdrop-blur-md sm:left-[2%]">
            <p className="text-[9px] font-bold uppercase tracking-[.2em] text-[#d7bd8a]">Our shared journey</p>
            <p className="mt-1 font-display text-xs font-semibold text-silver">Class of 2025</p>
          </div>
          <div className="absolute right-[1%] top-[12%] rounded-full border border-[#d7bd8a]/20 bg-[#141618]/90 px-4 py-2 text-[9px] font-bold uppercase tracking-[.18em] text-silver/75 shadow-xl backdrop-blur-md sm:right-0">BUK <span className="text-[#d7bd8a]">·</span> Kano</div>
        </div>
      </div>
    </section>
  )
}

function About({ text }) {
  const pillars = [[BookOpen, 'Learn', 'Shared notes, past questions, an AI tutor and quizzes in one place.'], [Users, 'Connect', 'A class community for questions, events and the moments in between.'], [TrendingUp, 'Grow', 'Study plans, progress tracking and friendly competition to keep us moving.']]
  return (
    <section id="about" className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="grid items-end gap-7 md:grid-cols-[.8fr_1.2fr] md:gap-16">
        <div><p className="section-kicker">Our foundation</p><h2 className="mt-4 font-display text-3xl font-semibold leading-tight text-silver sm:text-4xl">One Class.<br /><span className="text-[#d7bd8a]">One Family.</span></h2></div>
        <div className="max-w-2xl border-l border-[#d7bd8a]/30 pl-5 text-sm leading-7 text-silver/60 sm:pl-7 sm:text-base sm:leading-8">{(text || '').split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
      </div>
      <div className="mt-14 grid gap-3 sm:mt-16 sm:grid-cols-3 sm:gap-4">{pillars.map(([I, t, d], i) => (
        <article key={t} className="premium-card group relative min-h-56 overflow-hidden rounded-2xl p-6 sm:p-7">
          <div className="absolute right-5 top-4 font-display text-4xl text-white/[.045]">0{i + 1}</div>
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-[#d7bd8a]/20 bg-[#d7bd8a]/[.07] text-[#d7bd8a] transition group-hover:border-[#d7bd8a]/50 group-hover:bg-[#d7bd8a]/[.12]"><I className="h-5 w-5" /></span>
          <h3 className="mt-7 font-display text-xl font-semibold text-silver">{t}</h3><p className="mt-2 max-w-xs text-sm leading-6 text-silver/50">{d}</p>
        </article>))}</div>
    </section>
  )
}

function Reps() {
  const [reps, setReps] = useState(null)
  useEffect(() => { supabase.from('representatives').select('*').order('sort').then(({ data }) => setReps(data || [])) }, [])
  return (
    <section id="representatives" className="relative overflow-hidden border-y border-white/[.06] bg-[#101214] py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,#d7bd8a0b,transparent_55%)]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center"><p className="section-kicker">The people behind our community</p><h2 className="mt-4 font-display text-3xl font-semibold text-silver sm:text-4xl">Your Representatives</h2><p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-silver/50">Dedicated classmates helping our community learn, connect, and move forward together.</p></div>
        {!reps ? <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map(n => <div key={n} className="h-64 animate-pulse rounded-2xl border border-white/[.06] bg-white/[.025]" />)}</div> : !reps.length
          ? <p className="mx-auto mt-12 max-w-lg rounded-2xl border border-white/[.08] bg-white/[.025] px-6 py-10 text-center text-sm text-silver/50">Our representatives will be announced here.</p>
          : <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{reps.map(r => (
            <article key={r.id} className="premium-card group rounded-2xl p-6 sm:p-7">
              <div className="flex items-center gap-4">
                {r.photo_path ? <img src={pub(r.photo_path)} alt={r.full_name} loading="lazy" className="h-[76px] w-[76px] rounded-full border border-[#d7bd8a]/40 object-cover p-1" />
                  : <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full border border-[#d7bd8a]/40 bg-[#d7bd8a]/[.07] font-display text-2xl text-[#d7bd8a]">{r.full_name.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>}
                <div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-[.2em] text-[#d7bd8a]">{r.programme === 'BDS' ? 'Dentistry' : r.programme === 'MBBS' ? 'Medicine' : 'Leadership'}</p><h3 className="mt-1 truncate font-display text-lg font-semibold text-silver">{r.full_name}</h3><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.14em] text-silver/45">{r.role}</p></div>
              </div>
              {r.bio && <p className="mt-5 border-t border-white/[.07] pt-4 text-sm leading-6 text-silver/55">{r.bio}</p>}
            </article>))}</div>}
      </div>
    </section>
  )
}

function GetApp({ appUrl }) {
  const [tab, setTab] = useState(/iphone|ipad/i.test(navigator.userAgent) ? 'ios' : /android/i.test(navigator.userAgent) ? 'android' : 'desktop')
  const steps = { android: ['Open the Elitus app link in Chrome.', 'Tap the ⋮ menu, then “Install app” (or “Add to Home screen”).', 'Open Elitus from your home screen.'], ios: ['Open the Elitus app link in Safari.', 'Tap the Share button, then “Add to Home Screen”.', 'Open Elitus from your home screen.'], desktop: ['Open the Elitus app link in Chrome or Edge.', 'Click the install icon at the right of the address bar.', 'Elitus opens as its own window.'] }
  return (
    <section id="app" className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="overflow-hidden rounded-[2rem] border border-[#d7bd8a]/20 bg-[radial-gradient(ellipse_at_0%_0%,#d7bd8a12,transparent_45%),linear-gradient(145deg,#17191b,#101112_60%)] shadow-[0_30px_90px_-50px_#000]">
        <div className="grid lg:grid-cols-[.9fr_1.1fr]">
          <div className="flex flex-col justify-between border-b border-white/[.07] p-7 sm:p-10 lg:border-b-0 lg:border-r lg:p-12">
            <div><p className="section-kicker">Your class, wherever you are</p><h2 className="mt-5 max-w-md font-display text-3xl font-semibold leading-tight text-silver sm:text-4xl">Get the Elitus <span className="text-[#d7bd8a]">App</span></h2><p className="mt-5 max-w-md text-sm leading-7 text-silver/55">Free for every student. No store, no payment. Install it on your phone in under a minute, and sign in with your matric number and the class code.</p></div>
            <div className="mt-10 flex items-center gap-3 border-t border-white/[.08] pt-5 text-[9px] font-semibold uppercase tracking-[.18em] text-white/40"><span className="grid h-8 w-8 place-items-center rounded-full border border-[#d7bd8a]/25 text-[#d7bd8a]"><Download className="h-3.5 w-3.5" /></span>Install in under a minute</div>
          </div>
          <div className="p-6 sm:p-9 lg:p-12">
            <div className="flex gap-1 rounded-full border border-white/[.07] bg-black/20 p-1" role="tablist" aria-label="Choose your device">{[['android', 'Android', Smartphone], ['ios', 'iPhone', Smartphone], ['desktop', 'Computer', Monitor]].map(([k, l, I]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-[10px] font-semibold transition sm:gap-2 sm:text-xs ${tab === k ? 'bg-[#d7bd8a] text-[#171513] shadow-sm' : 'text-white/45 hover:text-white/80'}`}><I className="h-3.5 w-3.5" />{l}</button>))}</div>
            <ol className="mt-7 space-y-4">{steps[tab].map((s, i) => (<li key={i} className="flex items-start gap-4 rounded-xl border border-white/[.06] bg-white/[.02] px-4 py-3.5"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#d7bd8a]/35 font-display text-xs text-[#d7bd8a]">{String(i + 1).padStart(2, '0')}</span><span className="pt-1 text-xs leading-5 text-silver/75 sm:text-sm">{s}</span></li>))}</ol>
            {appUrl ? <a href={appUrl} className="mt-6 flex h-12 items-center justify-center gap-2 rounded-full bg-[#d7bd8a] text-xs font-bold text-[#171513] transition hover:bg-[#eddbb6]"><Download className="h-4 w-4" />Open Elitus<ArrowRight className="h-4 w-4" /></a>
              : <p className="mt-6 rounded-xl border border-white/[.06] bg-black/20 p-3.5 text-center text-xs text-white/40">The app link will appear here once the app is live.</p>}
          </div>
        </div>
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
      <Nav /><main><Hero /><About text={s.about} /><Reps /><Gallery /><GetApp appUrl={appUrl} /></main>
      <footer className="border-t border-white/[.07] bg-[#08090a] px-5 py-10 text-center sm:px-8 sm:py-12">
        <a href="#top" className="inline-flex items-center gap-3">
          <img src="/favicon.png" alt="" width="36" height="36" className="rounded-full border border-[#d7bd8a]/30 p-0.5" />
          <span className="text-left"><span className="block font-display text-[10px] font-bold tracking-[.18em] text-silver">THE ELITUS MEDICS 25</span><span className="mt-1 block text-[9px] uppercase tracking-[.16em] text-white/35">MBBS / BDS U25 · Bayero University Kano</span></span>
        </a>
        <div className="mx-auto mt-7 h-px max-w-5xl bg-gradient-to-r from-transparent via-white/10 to-transparent" />
        <p className="mt-5 text-[9px] font-medium uppercase tracking-[.2em] text-white/30">One class. One community. One academic home.</p>
      </footer>
    </>
  )
}
