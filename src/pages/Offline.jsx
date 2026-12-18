import { useState } from 'react'
import { WifiOff, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Mark } from '../components/Logo'
import { Button } from '../components/ui'
import { savedFiles, offlineUrl } from '../lib/offlineFiles'
export default function Offline() {
  const [files] = useState(() => Object.entries(savedFiles()))
  async function open(id) {
    const w = window.open('', '_blank'); const url = await offlineUrl(id)
    if (url && w) w.location.href = url; else w?.close()
  }
  return (
    <div className="grid min-h-full place-items-center px-6 py-10">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto mb-6 flex w-fit items-center gap-3"><Mark size={40} /><WifiOff className="h-6 w-6 animate-pulse text-muted" /></div>
        <h1 className="text-xl font-bold">You’re offline</h1>
        <p className="mt-2 text-sm text-muted">Check your connection and try again. The AI Tutor, Community and quizzes need internet, but the materials you saved still open.</p>
        <div className="mt-6 flex justify-center gap-2"><Button variant="dark" onClick={() => location.reload()}>Try again</Button><Link to="/"><Button variant="outline">Open app</Button></Link></div>
        <div className="mt-8 text-left">
          <p className="mb-2 text-sm font-semibold">Saved for offline ({files.length})</p>
          {files.length ? <ul className="divide-y divide-line rounded-card border border-line bg-surface">{files.map(([id, f]) => (
            <li key={id}><button onClick={() => open(id)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm"><FileText className="h-4 w-4 shrink-0 text-muted" /><span className="truncate">{f.title}</span></button></li>))}</ul>
            : <p className="text-sm text-muted">Nothing saved yet. In Academics, tap the download icon on a file to keep it for offline use.</p>}
        </div>
      </div>
    </div>
  )
}
