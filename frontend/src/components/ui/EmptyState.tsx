import type { ReactNode } from 'react'
import { BellMotif } from './BellMotif'

type EmptyStateProps = {
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="ix-state-box">
      <BellMotif size="md" />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}
