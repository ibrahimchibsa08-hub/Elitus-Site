import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, Maximize2, X, Film } from 'lucide-react'
import { supabase, pub } from '../lib/supabase'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
const thumb = (it) => it.thumb_path ? pub(it.thumb_path) : it.kind === 'image' ? pub(it.file_path) : null
const when = (d) => d ? new Date(d).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : ''

function Media({ it }) {
  if (it.kind === 'video') return <video key={it.id} controls playsInline preload="metadata" poster={thumb(it) || undefined} src={pub(it.file_path)} className="max-h-full max-w-full" />
  return <img key={it.id} src={pub(it.file_path)} alt={it.title || 'Class photo'} className="max-h-full max-w-full object-contain" />
}

function Viewer({ items, index, go, playing, setPlaying, halls, full, onOpen, onClose }) {
  const it = items[index], hall = halls.find(h => h.id === it.hall_id), touch = useRef(0)
  const swipe = { onTouchStart: e => { touch.current = e.touches[0].clientX }, onTouchEnd: e => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1) } }
  const btn = 'grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/55 text-white shadow-lg backdrop-blur transition hover:scale-105 hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d7bd8a]'
  return (
    <div className={full ? 'fixed inset-0 z-50 flex flex-col bg-black/95' : ''} role={full ? 'dialog' : undefined} aria-modal={full || undefined} aria-label="Gallery viewer">
      {full && <div className="flex items-center justify-between p-4"><span className="text-sm font-medium tracking-wide text-white/70">{String(index + 1).padStart(2, '0')} <span className="text-white/35">/</span> {String(items.length).padStart(2, '0')}</span><button onClick={onClose} aria-label="Close" className={btn}><X className="h-5 w-5" /></button></div>}
      <div className={`relative ${full ? 'flex-1 px-4' : 'spot rounded-[1.5rem] border border-white/10 bg-[#090a0b] px-3 pb-4 pt-3 shadow-[0_30px_90px_-40px_#000] sm:rounded-[2rem] sm:px-6 sm:pb-6 sm:pt-6'}`} {...swipe}>
        <div className={`mx-auto flex items-center justify-center ${full ? 'h-full' : 'h-[52vw] max-h-[540px] min-h-[260px]'}`}>
          {full ? <Media it={it} /> : <div className="frame max-h-full max-w-full cursor-zoom-in rounded-lg" onClick={onOpen}><div className="mat flex max-h-[calc(52vw-30px)] items-center justify-center overflow-hidden rounded sm:max-h-[500px]"><Media it={it} /></div></div>}
        </div>
        <button onClick={() => go(-1)} aria-label="Previous" className={`${btn} absolute left-2 top-1/2 -translate-y-1/2 sm:left-4`}><ChevronLeft className="h-5 w-5" /></button>
        <button onClick={() => go(1)} aria-label="Next" className={`${btn} absolute right-2 top-1/2 -translate-y-1/2 sm:right-4`}><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className={`flex flex-wrap items-center justify-between gap-4 ${full ? 'p-4' : 'mx-auto mt-5 w-full max-w-3xl'}`}>
        <div className="plaque min-w-0 flex-1 rounded-xl px-5 py-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#4a4d51]">{hall ? `Hall ${ROMAN[halls.indexOf(hall)] || ''} · ${hall.name}` : 'The collection'}{it.taken_on && ` · ${when(it.taken_on)}`}</p>
          {it.title && <p className="font-display text-lg font-semibold leading-snug">{it.title}</p>}
          {it.caption && <p className="mt-0.5 text-sm text-[#2a2c2f]">{it.caption}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} className={btn}>{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
          {!full && <button onClick={onOpen} aria-label="Full screen" className={btn}><Maximize2 className="h-5 w-5" /></button>}
        </div>
      </div>
    </div>
  )
}

export default function Gallery() {
  const [halls, setHalls] = useState([]); const [all, setAll] = useState(null); const [err, setErr] = useState(false)
  const [hall, setHall] = useState('all'); const [index, setIndex] = useState(0); const [playing, setPlaying] = useState(false); const [full, setFull] = useState(false)
  const load = () => { setErr(false); Promise.all([supabase.from('gallery_halls').select('*').order('sort'), supabase.from('gallery_items').select('*').order('created_at', { ascending: false })])
    .then(([h, i]) => { if (h.error || i.error) throw 0; setHalls(h.data); setAll(i.data) }).catch(() => setErr(true)) }
  useEffect(load, [])
  const items = useMemo(() => (all || []).filter(i => hall === 'all' || i.hall_id === hall), [all, hall])
  const go = (d) => setIndex(i => (i + d + items.length) % items.length)
  useEffect(() => { setIndex(0) }, [hall])
  useEffect(() => {
    if (!playing || !items.length || items[index]?.kind === 'video') return
    const t = setTimeout(() => setIndex(i => (i + 1) % items.length), 5500); return () => clearTimeout(t)
  }, [playing, index, items])
  useEffect(() => {
    if (!full) return
    const k = (e) => { if (e.key === 'Escape') setFull(false); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1) }
    document.body.style.overflow = 'hidden'; addEventListener('keydown', k)
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', k) }
  }, [full, items.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const count = (id) => (all || []).filter(i => i.hall_id === id).length

  return (
    <section id="gallery" className="relative isolate overflow-hidden bg-[#0b0c0e] py-20 sm:py-28">
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_0%,#6e593522,transparent_48%),linear-gradient(180deg,#111315_0%,#0b0c0e_48%,#101112_100%)]" />
      <div className="pointer-events-none absolute left-1/2 top-0 z-0 h-px w-3/4 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#d7bd8a]/35 to-transparent" />
      <div className="relative z-10 mx-auto max-w-6xl px-5">
        <header className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.34em] text-[#d7bd8a] sm:text-xs">
            <span className="h-px w-7 bg-[#d7bd8a]/55" />The Elitus Museum<span className="h-px w-7 bg-[#d7bd8a]/55" />
          </p>
          <h2 className="engrave mt-5 font-display text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">A Record of Our Journey</h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-silver/65 sm:text-base">Step into our halls. Every photograph and film is a moment from the class that became a family.</p>
          <div className="mx-auto mt-7 flex w-fit items-center gap-3 text-[10px] font-semibold uppercase tracking-[.24em] text-white/35">
            <span className="h-1 w-1 rounded-full bg-[#d7bd8a]" />Memories, preserved<span className="h-1 w-1 rounded-full bg-[#d7bd8a]" />
          </div>
        </header>

        {err ? <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-white/10 bg-white/[.03] p-10 text-center text-ash"><p>The museum couldn’t open just now.</p><button onClick={load} className="mt-5 rounded-full border border-[#d7bd8a]/40 px-6 py-2.5 text-sm font-semibold text-[#e2d2b2] transition hover:bg-[#d7bd8a]/10">Try again</button></div>
        : !all ? <div className="mx-auto mt-16 h-80 max-w-5xl animate-pulse rounded-[2rem] border border-white/5 bg-white/[.04]" aria-label="Loading gallery" />
        : !all.length ? <div className="mx-auto mt-16 max-w-lg rounded-2xl border border-white/10 bg-white/[.03] p-10 text-center"><p className="font-display text-xl text-silver">The museum is being curated</p><p className="mt-2 text-sm leading-6 text-ash">New photographs and films are on their way. Check back soon.</p></div>
        : <>
          <div className="mt-12 flex gap-2 overflow-x-auto pb-3 sm:mt-14 sm:gap-3" role="tablist" aria-label="Halls">
            {[{ id: 'all', name: 'All halls', n: all.length }, ...halls.filter(h => count(h.id)).map(h => ({ ...h, n: count(h.id) }))].map(h => (
              <button key={h.id} role="tab" aria-selected={hall === h.id} onClick={() => { setHall(h.id); setPlaying(false) }}
                className={`group flex shrink-0 items-center gap-3 rounded-full border px-4 py-2.5 text-left transition sm:px-5 ${hall === h.id ? 'border-[#d7bd8a]/50 bg-[#d7bd8a]/10 text-[#f0dfbd] shadow-[inset_0_0_20px_#d7bd8a0a]' : 'border-white/10 bg-white/[.025] text-silver/65 hover:border-white/25 hover:bg-white/[.06] hover:text-silver'}`}>
                <span className={`grid h-8 w-8 place-items-center rounded-full text-[10px] font-bold ${hall === h.id ? 'bg-[#d7bd8a] text-[#171513]' : 'bg-white/[.07] text-white/55'}`}>{h.id === 'all' ? '✦' : ROMAN[halls.findIndex(x => x.id === h.id)] || ''}</span>
                <span><span className="block text-[10px] font-bold uppercase tracking-[.16em] opacity-55">{h.id === 'all' ? 'Explore' : `Hall ${ROMAN[halls.findIndex(x => x.id === h.id)] || ''}`}</span><span className="font-display text-sm font-semibold">{h.name}</span></span>
                <span className="ml-1 text-[10px] tabular-nums opacity-45">{String(h.n).padStart(2, '0')}</span></button>))}
          </div>

          <div className="mt-7 sm:mt-9">
            {items.length ? <>
              <div className="mx-auto max-w-5xl">
                <Viewer items={items} index={index} go={go} playing={playing} setPlaying={setPlaying} halls={halls} onOpen={() => setFull(true)} />
                <div className="mx-auto mt-5 flex max-w-3xl items-center gap-2 overflow-x-auto px-1 pb-2" aria-label="Catalogue">{items.map((it, n) => (
                  <button key={it.id} onClick={() => setIndex(n)} aria-label={`View ${it.title || 'item'} ${n + 1}`} aria-current={n === index} className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition sm:h-16 sm:w-24 ${n === index ? 'border-[#d7bd8a] opacity-100 shadow-[0_0_18px_#d7bd8a35]' : 'border-white/10 opacity-50 hover:border-white/30 hover:opacity-90'}`}>
                    {thumb(it) ? <img src={thumb(it)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center bg-steel"><Film className="h-5 w-5 text-ash" /></span>}
                    {it.kind === 'video' && <Film className="absolute bottom-1 right-1 h-3.5 w-3.5 text-white drop-shadow" />}</button>))}</div>
              </div>

              <div className="mb-8 mt-20 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5 sm:mt-24">
                <div><p className="text-[10px] font-bold uppercase tracking-[.28em] text-[#d7bd8a]">Collected moments</p><h3 className="mt-2 font-display text-2xl font-semibold text-silver sm:text-3xl">The Collection</h3></div>
                <p className="text-xs font-medium uppercase tracking-[.16em] text-white/40">{items.length} {items.length === 1 ? 'piece' : 'pieces'} <span className="mx-1.5 text-[#d7bd8a]/60">·</span> {hall === 'all' ? 'All halls' : halls.find(h => h.id === hall)?.name}</p>
              </div>
              <div className="columns-2 gap-3 sm:columns-2 sm:gap-4 md:columns-3 lg:columns-4">{items.map((it, n) => {
                const itemHall = halls.find(h => h.id === it.hall_id)
                return <figure key={it.id} className="group mb-3 break-inside-avoid overflow-hidden rounded-xl border border-white/[.08] bg-[#131517] shadow-[0_12px_30px_-20px_#000] transition duration-300 hover:-translate-y-1 hover:border-[#d7bd8a]/35 hover:shadow-[0_24px_40px_-24px_#000] sm:mb-4 sm:rounded-2xl">
                  <button onClick={() => { setIndex(n); setFull(true) }} aria-label={`Open ${it.title || 'item'} ${n + 1}`} className="relative block w-full overflow-hidden text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#d7bd8a]">
                    {thumb(it) ? <img src={thumb(it)} alt={it.title || 'Class photo'} loading="lazy" width={it.width || undefined} height={it.height || undefined} className="block h-auto w-full transition duration-700 ease-out group-hover:scale-[1.045]" /> : <div className="grid aspect-video place-items-center bg-gradient-to-br from-[#25282b] to-[#101112]"><Film className="h-8 w-8 text-[#d7bd8a]/60" /></div>}
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 opacity-70 transition group-hover:opacity-100" />
                    <span className="absolute left-2.5 top-2.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.16em] text-white/85 backdrop-blur sm:left-3 sm:top-3">{it.kind === 'video' ? 'Film' : 'Photograph'}</span>
                    {it.kind === 'video' && <span className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur sm:right-3 sm:top-3"><Play className="h-3.5 w-3.5 fill-current" /></span>}
                  </button>
                  <figcaption className="px-3 py-3 sm:px-4 sm:py-3.5">
                    <p className="truncate font-display text-xs font-semibold text-silver sm:text-sm">{it.title || 'A class memory'}</p>
                    <p className="mt-1.5 truncate text-[9px] font-medium uppercase tracking-[.14em] text-white/40 sm:text-[10px]">{itemHall?.name || 'Elitus archive'}{it.taken_on && ` · ${when(it.taken_on)}`}</p>
                  </figcaption>
                </figure>
              })}</div>
            </> : <p className="py-16 text-center text-ash">This hall is empty for now.</p>}
          </div>
          {full && items.length > 0 && <Viewer items={items} index={index} go={go} playing={playing} setPlaying={setPlaying} halls={halls} full onClose={() => setFull(false)} />}
        </>}
      </div>
    </section>
  )
}
