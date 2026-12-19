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
  const btn = 'grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/50 text-silver backdrop-blur hover:bg-black/70'
  return (
    <div className={full ? 'fixed inset-0 z-50 flex flex-col bg-black/95' : ''} role={full ? 'dialog' : undefined} aria-modal={full || undefined} aria-label="Gallery viewer">
      {full && <div className="flex items-center justify-between p-4"><span className="text-sm text-ash">{index + 1} / {items.length}</span><button onClick={onClose} aria-label="Close" className={btn}><X className="h-5 w-5" /></button></div>}
      <div className={`relative ${full ? 'flex-1 px-4' : 'spot rounded-b-[40px] px-3 pb-2 pt-8 sm:px-10'}`} {...swipe}>
        <div className={`mx-auto flex items-center justify-center ${full ? 'h-full' : 'h-[52vw] max-h-[540px] min-h-[260px]'}`}>
          {full ? <Media it={it} /> : <div className="frame max-h-full max-w-full cursor-zoom-in" onClick={onOpen}><div className="mat flex max-h-[calc(52vw-30px)] items-center justify-center sm:max-h-[500px]"><Media it={it} /></div></div>}
        </div>
        <button onClick={() => go(-1)} aria-label="Previous" className={`${btn} absolute left-2 top-1/2 -translate-y-1/2 sm:left-4`}><ChevronLeft className="h-5 w-5" /></button>
        <button onClick={() => go(1)} aria-label="Next" className={`${btn} absolute right-2 top-1/2 -translate-y-1/2 sm:right-4`}><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className={`flex flex-wrap items-center justify-between gap-4 ${full ? 'p-4' : 'mx-auto mt-5 w-full max-w-3xl'}`}>
        <div className="plaque min-w-0 flex-1 rounded-sm px-5 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#4a4d51]">{hall ? `Hall ${ROMAN[halls.indexOf(hall)] || ''} · ${hall.name}` : 'The collection'}{it.taken_on && ` · ${when(it.taken_on)}`}</p>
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
    <section id="gallery" className="relative bg-gradient-to-b from-ink via-panel to-ink py-24">
      <div className="mx-auto max-w-6xl px-5">
        <p className="text-center text-xs font-bold uppercase tracking-[.3em] text-crimson">The Elitus Museum</p>
        <h2 className="engrave mt-3 text-center font-display text-4xl font-bold sm:text-5xl">A Record of Our Journey</h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-ash">Step into our halls. Every photograph and film is a moment from the class that became a family.</p>

        {err ? <div className="mt-14 text-center text-ash"><p>The museum couldn’t open just now.</p><button onClick={load} className="steel-border mt-4 rounded-full px-6 py-2.5 text-sm font-semibold">Try again</button></div>
        : !all ? <div className="mt-14 h-80 animate-pulse rounded-2xl bg-steel" aria-label="Loading gallery" />
        : !all.length ? <div className="steel-border mx-auto mt-14 max-w-lg rounded-2xl p-10 text-center"><p className="font-display text-xl">The museum is being curated</p><p className="mt-2 text-sm text-ash">New photographs and films are on their way. Check back soon.</p></div>
        : <>
          <div className="mt-12 flex gap-3 overflow-x-auto pb-3" role="tablist" aria-label="Halls">
            {[{ id: 'all', name: 'All halls', n: all.length }, ...halls.filter(h => count(h.id)).map(h => ({ ...h, n: count(h.id) }))].map((h, n) => (
              <button key={h.id} role="tab" aria-selected={hall === h.id} onClick={() => { setHall(h.id); setPlaying(false) }}
                className={`shrink-0 rounded-sm px-5 py-3 text-left transition ${hall === h.id ? 'plaque' : 'steel-border text-silver hover:brightness-125'}`}>
                <span className="block text-[10px] font-bold uppercase tracking-[.22em] opacity-70">{h.id === 'all' ? 'Entrance' : `Hall ${ROMAN[halls.findIndex(x => x.id === h.id)] || ''}`}</span>
                <span className="font-display text-sm font-semibold">{h.name}</span> <span className="text-xs opacity-60">({h.n})</span></button>))}
          </div>

          <div className="mt-8">
            {items.length ? <>
              <Viewer items={items} index={index} go={go} playing={playing} setPlaying={setPlaying} halls={halls} onOpen={() => setFull(true)} />
              <div className="mx-auto mt-6 flex max-w-3xl gap-2 overflow-x-auto pb-2" aria-label="Catalogue">{items.map((it, n) => (
                <button key={it.id} onClick={() => setIndex(n)} aria-label={`View ${it.title || 'item'} ${n + 1}`} aria-current={n === index} className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-sm border-2 ${n === index ? 'border-silver' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  {thumb(it) ? <img src={thumb(it)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center bg-steel"><Film className="h-5 w-5 text-ash" /></span>}
                  {it.kind === 'video' && <Film className="absolute bottom-1 right-1 h-3.5 w-3.5 text-white drop-shadow" />}</button>))}</div>

              <h3 className="mt-20 text-center font-display text-2xl font-semibold">The Collection</h3>
              <div className="mt-8 columns-2 gap-5 md:columns-3 lg:columns-4">{items.map((it, n) => (
                <figure key={it.id} className="mb-5 break-inside-avoid">
                  <button onClick={() => { setIndex(n); setFull(true) }} aria-label={`Open ${it.title || 'item'} ${n + 1}`} className="frame group relative block w-full text-left"><div className="mat relative overflow-hidden">
                    {thumb(it) ? <img src={thumb(it)} alt={it.title || 'Class photo'} loading="lazy" width={it.width || undefined} height={it.height || undefined} className="w-full transition duration-500 group-hover:scale-[1.04]" /> : <div className="grid aspect-video place-items-center bg-steel"><Film className="h-8 w-8 text-ash" /></div>}
                    {it.kind === 'video' && <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60"><Play className="h-4 w-4" /></span>}</div></button>
                  {it.title && <figcaption className="plaque mx-auto -mt-1 w-[88%] rounded-sm px-3 py-1.5 text-center text-xs font-semibold">{it.title}</figcaption>}
                </figure>))}</div>
            </> : <p className="py-16 text-center text-ash">This hall is empty for now.</p>}
          </div>
          {full && items.length > 0 && <Viewer items={items} index={index} go={go} playing={playing} setPlaying={setPlaying} halls={halls} full onClose={() => setFull(false)} />}
        </>}
      </div>
    </section>
  )
}
