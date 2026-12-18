import { useEffect, useState } from 'react'
export function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('elitus-theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#181B19' : '#F5F4EF')
    localStorage.setItem('elitus-theme', theme)
  }, [theme])
  return [theme, () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))]
}
export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    addEventListener('online', on); addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])
  return online
}
export const isLowData = () => localStorage.getItem('elitus-lowdata') === '1' || navigator.connection?.saveData === true
export function useLowData() {
  const [on, setOn] = useState(isLowData())
  return [on, (v) => { localStorage.setItem('elitus-lowdata', v ? '1' : '0'); setOn(v) }]
}
export function useInstall() {
  const [evt, setEvt] = useState(null)
  const [installed, setInstalled] = useState(matchMedia('(display-mode: standalone)').matches || !!navigator.standalone)
  useEffect(() => {
    const on = (e) => { e.preventDefault(); setEvt(e) }, done = () => setInstalled(true)
    addEventListener('beforeinstallprompt', on); addEventListener('appinstalled', done)
    return () => { removeEventListener('beforeinstallprompt', on); removeEventListener('appinstalled', done) }
  }, [])
  return { installed, canPrompt: !!evt, ios: /iphone|ipad|ipod/i.test(navigator.userAgent), install: async () => { evt.prompt(); await evt.userChoice; setEvt(null) } }
}
