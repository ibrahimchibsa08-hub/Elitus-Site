import { useCallback, useEffect, useState } from 'react'
// Loads data with loading/error states; reload() refetches, setData() updates optimistically.
export function useData(fn, deps = []) {
  const [s, set] = useState({ data: null, error: null, loading: true })
  const run = useCallback(async () => {
    set(p => ({ ...p, loading: true, error: null }))
    try { set({ data: await fn(), error: null, loading: false }) }
    catch (error) { set({ data: null, error, loading: false }) }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { run() }, [run])
  return { ...s, reload: run, setData: (d) => set(p => ({ ...p, data: typeof d === 'function' ? d(p.data) : d })) }
}
export const unwrap = (res) => { if (res.error) throw res.error; return res.data }
export const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
