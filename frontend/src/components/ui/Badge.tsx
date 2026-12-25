import type { ReactNode } from 'react'
import { STRINGS } from '../../content/strings'

export type BadgeVariant =
  | 'received'
  | 'critical'
  | 'high'
  | 'normal'
  | 'low'
  | 'delivered'
  | 'held'
  | 'suppressed'
  | 'failed'
  | 'acknowledged'
  | 'digest_pending'
  | 'digested'
  | 'simulated'
  | 'neutral'

type BadgeProps = {
  variant: BadgeVariant
  children?: ReactNode
  showDot?: boolean
  className?: string
}

const defaultLabels: Partial<Record<BadgeVariant, string>> = {
  ...STRINGS.urgency,
  ...STRINGS.status,
  simulated: 'Simulated',
}

export function Badge({ variant, children, showDot = true, className = '' }: BadgeProps) {
  const label = children ?? defaultLabels[variant] ?? variant
  return (
    <span className={`ix-badge ix-badge-${variant} ${className}`.trim()}>
      {showDot && <span className="ix-badge-dot" aria-hidden="true" />}
      {label}
    </span>
  )
}
