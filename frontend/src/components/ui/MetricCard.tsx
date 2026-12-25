import type { ReactNode } from 'react'
import { Card } from './Card'

type MetricCardProps = {
  label: string
  value: string
  caption: string
  icon: ReactNode
}

export function MetricCard({ label, value, caption, icon }: MetricCardProps) {
  return (
    <Card as="article" className="ix-metric-card">
      <div className="ix-metric-head">
        <span>{label}</span>
        <span style={{ color: 'var(--ix-blue)' }} aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="ix-metric-value">{value}</div>
      <div className="ix-metric-caption">{caption}</div>
    </Card>
  )
}
