import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Layers, RotateCcw, Search, Target, Play, Square } from 'lucide-react'
import { Card, Button, Modal } from '../components/ui'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { REGIONS } from '../anatomy/regions'
import { isLowData } from '../lib/hooks'

const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]] } return x }
const SEL = '#573340', HOME = [0, .26, 4.65]

export default function Anatomy() {
  const mount = useRef(), pin = useRef(), api = useRef({})
  const [region, setRegion] = useState(REGIONS[0])
  const [status, setStatus] = useState('loading')
  const [layers, setLayers] = useState([]); const [sel, setSel] = useState(null)
  const [explode, setExplode] = useState(0); const [q, setQ] = useState(''); const [panel, setPanel] = useState(false)
  const [quiz, setQuiz] = useState(null); const [toast, setToast] = useState('')
  const quizRef = useRef(null); quizRef.current = quiz

  // Scene setup (once)
  useEffect(() => {
    const el = mount.current
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a111c')
    const camera = new THREE.PerspectiveCamera(39, 1, .1, 100); camera.position.set(...HOME)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(isLowData() ? 1 : Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1
    el.appendChild(renderer.domElement); renderer.domElement.style.touchAction = 'none'
    const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture
    const controls = new OrbitControls(camera, renderer.domElement)
    Object.assign(controls, { enableDamping: true, dampingFactor: .075, minDistance: 2.5, maxDistance: 8 }); controls.target.set(0, .02, 0)
    scene.add(new THREE.HemisphereLight(0xb9d5f1, 0x372c32, 1.1))
    for (const [c, i, p] of [[0xffe6d9, 3.1, [3.2, 4.3, 5]], [0x87a9ff, 1.5, [-4, 1.4, 2]], [0x54d6df, 2.1, [0, 2.5, -4]]]) { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l) }
    const resize = () => { const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()

    const a = api.current = { scene, camera, controls, groups: new Map(), meshes: [], selected: null, pinTarget: null }
    a.select = (mesh) => { if (a.selected) a.selected.material.emissive.set('#000000'); a.selected = mesh; if (mesh) mesh.material.emissive.set(SEL); setSel(mesh ? mesh.userData : null) }
    a.visible = () => a.meshes.filter(m => m.visible && m.parent?.visible)

    let down = null; const ray = new THREE.Raycaster(), pt = new THREE.Vector2()
    const dom = renderer.domElement
    dom.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
    dom.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || quizRef.current?.active) return
      const r = dom.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(pt, camera); const hit = ray.intersectObjects(a.visible(), false)[0]; if (hit) a.select(hit.object); down = null
    })

    const v = new THREE.Vector3(); let raf
    const tick = () => {
      raf = requestAnimationFrame(tick); controls.update()
      const m = pin.current
      if (m) { if (a.pinTarget) { a.pinTarget.getWorldPosition(v).project(camera); m.style.display = v.z < 1 ? 'block' : 'none'; m.style.left = `${(v.x * .5 + .5) * el.clientWidth}px`; m.style.top = `${(-v.y * .5 + .5) * el.clientHeight}px` } else m.style.display = 'none' }
      renderer.render(scene, camera)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controls.dispose()
      scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose() } })
      pmrem.dispose(); renderer.dispose(); renderer.domElement.remove()
    }
  }, [])

  // Load region
  useEffect(() => {
    let dead = false; setStatus('loading')
    const a = api.current
    a.select?.(null); a.groups.forEach(({ g }) => { a.scene.remove(g); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose() } }) })
    a.groups.clear(); a.meshes = []; a.pinTarget = null; setLayers([]); setExplode(0); setQuiz(null); setQ('')
    region.load().then(({ specs, meshes }) => {
      if (dead) return
      specs.forEach(s => { const g = new THREE.Group(); a.scene.add(g); a.groups.set(s.id, { g, spec: s }) })
      meshes.forEach(m => a.groups.get(m.userData.layer)?.g.add(m)); a.meshes = meshes
      setLayers(specs.map(s => ({ ...s, count: meshes.filter(m => m.userData.layer === s.id).length, on: true }))); setStatus('ready')
    }).catch(() => !dead && setStatus(region.kind === 'glb' ? 'missing' : 'error'))
    return () => { dead = true }
  }, [region])

  useEffect(() => { for (const { g, spec } of api.current.groups?.values() || []) g.position.set(...spec.offset.map(o => o * explode / 100)) }, [explode, status])
  useEffect(() => { api.current.pinTarget = quiz?.active ? quiz.stations[quiz.i] : null }, [quiz])
  const say = (t) => { setToast(t); setTimeout(() => setToast(''), 2400) }

  function toggle(id) {
    const a = api.current, row = layers.find(l => l.id === id)
    if (quizRef.current?.active) return say('Finish or end the pin test first.')
    a.groups.get(id).g.visible = !row.on
    if (row.on && a.selected?.userData.layer === id) a.select(null)
    setLayers(ls => ls.map(l => l.id === id ? { ...l, on: !l.on } : l))
  }
  function setAll(on) {
    if (quizRef.current?.active) return say('Finish or end the pin test first.')
    const a = api.current; a.groups.forEach(({ g }) => { g.visible = on }); if (!on) a.select(null)
    setLayers(ls => ls.map(l => ({ ...l, on })))
  }
  function focus(m) {
    const a = api.current, id = m.userData.layer
    a.groups.get(id).g.visible = true; setLayers(ls => ls.map(l => l.id === id ? { ...l, on: true } : l))
    a.select(m); const p = new THREE.Vector3(); m.getWorldPosition(p); a.controls.target.copy(p); setQ('')
  }
  const reset = () => { const a = api.current; a.camera.position.set(...HOME); a.controls.target.set(0, .02, 0); a.controls.update() }
  const hits = q.trim() ? api.current.meshes.filter(m => m.userData.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []

  // Pin test
  const choices = (t) => shuffle([t, ...shuffle(api.current.visible().filter(m => m !== t)).slice(0, 3)])
  function startQuiz() {
    if (quiz?.active) return setQuiz(null)
    const vis = api.current.visible(); if (vis.length < 5) return say('Show at least five structures first.')
    api.current.select(null); const stations = shuffle(vis).slice(0, 5)
    setQuiz({ active: true, stations, i: 0, score: 0, answered: null, seconds: 60, opts: choices(stations[0]) })
  }
  const answer = (opt) => setQuiz(s => s.answered ? s : { ...s, answered: { opt }, score: s.score + (opt === s.stations[s.i] ? 1 : 0) })
  const next = () => setQuiz(s => s.i === 4 ? { ...s, active: false, done: true } : { ...s, i: s.i + 1, answered: null, seconds: 60, opts: choices(s.stations[s.i + 1]) })
  useEffect(() => {
    if (!quiz?.active || quiz.answered) return
    if (quiz.seconds <= 0) { answer(null); return }
    const t = setTimeout(() => setQuiz(s => s && { ...s, seconds: s.seconds - 1 }), 1000); return () => clearTimeout(t)
  }, [quiz]) // eslint-disable-line react-hooks/exhaustive-deps

  const LayerList = () => (
    <div>
      <ul className="space-y-0.5">{layers.map(l => (
        <li key={l.id}><label className="flex min-h-[40px] cursor-pointer items-center gap-3 rounded-ctl px-2 hover:bg-line/50">
          <input type="checkbox" checked={l.on} onChange={() => toggle(l.id)} className="h-4 w-4 accent-[#C7F000]" aria-label={`Show ${l.label}`} />
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} /><span className="flex-1 text-sm">{l.label}</span><span className="text-xs text-muted">{l.count}</span></label></li>))}</ul>
      <div className="mt-3 grid grid-cols-2 gap-2"><Button variant="outline" className="h-9 text-xs" onClick={() => setAll(true)}>Show all</Button><Button variant="outline" className="h-9 text-xs" onClick={() => setAll(false)}>Hide all</Button></div>
    </div>)
  const d = sel?.details, cur = quiz?.stations?.[quiz.i]

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Anatomy Lab</h1><p className="text-sm text-muted">{region.system} · {region.name}{region.kind === 'procedural' && ' · schematic, not to scale'}</p></div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
        {REGIONS.length > 1 && <select value={region.id} onChange={e => setRegion(REGIONS.find(r => r.id === e.target.value))} aria-label="Body region" className="h-11 min-w-0 flex-1 rounded-ctl border border-line bg-surface px-3 text-sm outline-none focus:border-ink sm:w-52 sm:flex-none">{REGIONS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}
        <div className="relative w-full sm:w-64"><Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search structures" aria-label="Search structures" className="h-11 w-full rounded-ctl border border-line bg-surface pl-10 pr-3 text-sm outline-none focus:border-ink" />
          {hits.length > 0 && <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-ctl border border-line bg-surface shadow-lg">{hits.map(m => (
            <li key={m.uuid}><button onClick={() => focus(m)} className="block w-full px-3.5 py-2.5 text-left text-sm hover:bg-line/50">{m.userData.name}</button></li>))}</ul>}
        </div></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-card bg-[#0a111c]" style={{ height: 'min(62dvh, 620px)' }}>
            <div ref={mount} className="absolute inset-0" />
            {status === 'loading' && <div className="absolute inset-0 grid place-items-center text-sm text-[#91a2b8]" role="status">Loading model…</div>}
            {status === 'error' && <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-[#e8eef7]">Couldn’t load this region. Refresh and try again.</div>}
            {status === 'missing' && <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-[#e8eef7]"><div><p className="font-semibold">{region.name} isn’t installed yet</p><p className="mt-1 text-[#91a2b8]">An admin needs to add <code>{region.id}.glb</code> to <code>public/models</code>. See docs/ANATOMY_ASSETS.md.</p></div></div>}
            <div ref={pin} className="pointer-events-none absolute z-10 hidden" aria-hidden="true"><span className="block h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#ff526d] shadow-[0_0_0_5px_#ff526d44]" /></div>
            <div className="absolute left-3 top-3 flex gap-2">
              <button onClick={() => setPanel(true)} className="flex h-10 items-center gap-2 rounded-ctl bg-black/50 px-3 text-xs font-semibold text-white backdrop-blur lg:hidden"><Layers className="h-4 w-4" />Layers</button>
              <button onClick={reset} aria-label="Reset view" className="grid h-10 w-10 place-items-center rounded-ctl bg-black/50 text-white backdrop-blur"><RotateCcw className="h-4 w-4" /></button>
            </div>
            <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/40 px-3 py-1 text-[10px] text-[#9aacbf]">Anterior view · patient’s right is on your left</p>
            {toast && <p role="status" className="absolute bottom-12 left-1/2 -translate-x-1/2 rounded-ctl bg-ink px-3 py-2 text-xs text-bg">{toast}</p>}

            {quiz && (
              <div className="absolute inset-x-3 top-1/2 z-10 -translate-y-1/2 rounded-card border border-line bg-surface p-4 shadow-xl sm:left-1/2 sm:right-auto sm:w-96 sm:-translate-x-1/2" aria-live="polite">
                {quiz.done ? <>
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">Pin test complete</p>
                  <p className="mt-1 text-2xl font-extrabold">{quiz.score} / 5</p><p className="text-sm text-muted">{quiz.score >= 4 ? 'Excellent regional orientation.' : 'Review the structures and try another round.'}</p>
                  <Button className="mt-3 w-full" onClick={() => setQuiz(null)}>Close</Button></> : <>
                  <div className="flex justify-between text-xs font-bold uppercase tracking-wide text-muted"><span>Pin test · {quiz.i + 1}/5</span><span className={quiz.seconds < 10 ? 'text-danger' : ''}>{quiz.seconds}s</span></div>
                  <p className="mt-1 font-semibold">What is the red-pinned structure?</p>
                  <div className="mt-3 space-y-1.5">{quiz.opts.map(o => { const done = quiz.answered, right = o === cur
                    return <button key={o.uuid} disabled={!!done} onClick={() => answer(o)} className={`w-full rounded-ctl border px-3 py-2.5 text-left text-sm ${done && right ? 'border-ink bg-lime/50 font-semibold' : done && quiz.answered.opt === o ? 'border-danger bg-danger/10' : 'border-line hover:border-ink'}`}>{o.userData.name}</button> })}</div>
                  {quiz.answered && <><p className="mt-2 text-xs text-muted">{quiz.answered.opt === cur ? 'Correct.' : quiz.answered.opt ? `Not quite. It was ${cur.userData.name}.` : `Time. It was ${cur.userData.name}.`}</p>
                    <Button className="mt-2 w-full" onClick={next}>{quiz.i === 4 ? 'See results' : 'Next station'}</Button></>}</>}
              </div>)}
          </div>

          <Card className="flex flex-wrap items-center gap-4">
            <div className="min-w-[180px] flex-1"><label htmlFor="explode" className="mb-1 flex justify-between text-xs font-medium"><span>Explode view</span><span className="text-muted">{explode}%</span></label>
              <input id="explode" type="range" min="0" max="100" value={explode} onChange={e => setExplode(Number(e.target.value))} className="block w-full accent-[#C7F000]" /></div>
            <Button variant={quiz?.active ? 'outline' : 'dark'} onClick={startQuiz} disabled={status !== 'ready'}>{quiz?.active ? <><Square className="h-4 w-4" />End pin test</> : <><Play className="h-4 w-4" />Pin test</>}</Button>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="hidden lg:block"><h2 className="mb-2 flex items-center gap-2 font-semibold"><Layers className="h-4 w-4 text-muted" />Layers</h2><LayerList /></Card>
          <Card>
            <h2 className="mb-2 flex items-center gap-2 font-semibold"><Target className="h-4 w-4 text-muted" />Structure notes</h2>
            {sel ? <div className="space-y-3 text-sm">
              <div><p className="text-lg font-bold leading-tight">{sel.name}</p><p className="text-xs italic text-muted">{d.ta}</p></div>
              <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Origin / insertion or course</p><p>{d.course}</p></div>
              <div><p className="text-xs font-bold uppercase tracking-wide text-muted">Nerve &amp; blood supply</p><p>{d.supply}</p></div>
              <div className="rounded-ctl bg-lime/25 p-3"><p className="text-xs font-bold uppercase tracking-wide">Clinical correlate</p><p>{d.clinical}</p></div>
            </div> : <p className="text-sm text-muted">Tap any structure in the model, or search above, to see its name, course, supply and a clinical point.</p>}
          </Card>
        </aside>
      </div>
      <p className="text-center text-xs text-muted">Schematic teaching model built for Elitus. Confirm details with your lecturers and textbooks.</p>
      <Modal open={panel} onClose={() => setPanel(false)} title="Layers"><LayerList /></Modal>
    </div>
  )
}
