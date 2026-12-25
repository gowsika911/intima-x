import { AlertTriangle, RotateCw } from 'lucide-react'
import { Button } from './Button'
import { STRINGS } from '../../content/strings'

type ErrorStateProps = {
  title?: string
  description?: string
  onRetry?: () => void
}

export function ErrorState({
  title = STRINGS.errors.genericTitle,
  description = STRINGS.errors.genericBody,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="ix-state-box" role="alert">
      <span
        style={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: 'rgba(220, 38, 38, 0.1)',
          color: 'var(--ix-critical)',
        }}
        aria-hidden="true"
      >
        <AlertTriangle size={20} strokeWidth={2} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RotateCw size={18} strokeWidth={2} aria-hidden="true" />
          {STRINGS.errors.retry}
        </Button>
      )}
    </div>
  )
}
