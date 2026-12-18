// Study materials saved for offline use (Cache Storage + a small index in localStorage).
const CACHE = 'elitus-files', META = 'elitus-offline-meta'
const meta = () => { try { return JSON.parse(localStorage.getItem(META) || '{}') } catch { return {} } }
const key = (id) => new Request(`${location.origin}/offline-file/${id}`)
export const savedFiles = meta
export const savedIds = () => Object.keys(meta())
export async function saveOffline(r, url) {
  const res = await fetch(url); if (!res.ok) throw new Error('download failed')
  await (await caches.open(CACHE)).put(key(r.id), res)
  const m = meta(); m[r.id] = { title: r.title, mime: r.mime, size: r.file_size }; localStorage.setItem(META, JSON.stringify(m))
}
export async function removeOffline(id) {
  await (await caches.open(CACHE)).delete(key(id)); const m = meta(); delete m[id]; localStorage.setItem(META, JSON.stringify(m))
}
export async function offlineUrl(id) {
  const res = await (await caches.open(CACHE)).match(key(id)); return res ? URL.createObjectURL(await res.blob()) : null
}
