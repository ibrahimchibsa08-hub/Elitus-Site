import { Hammer } from 'lucide-react'
import { Card, EmptyState } from '../components/ui'
export default function Section({ title, phase }) {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold">{title}</h1>
      <Card className="mt-6"><EmptyState icon={Hammer} title={`${title} is being built`} text={`This section arrives in phase ${phase}.`} /></Card>
    </div>
  )
}
