import { CheckCircle2, AlertCircle, X } from 'lucide-react'

type ToastProps = {
  kind: 'success' | 'error'
  message: string
  onDismiss?: () => void
}

export function Toast({ kind, message, onDismiss }: ToastProps) {
  const Icon = kind === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div
      className={`ix-toast ix-toast-${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Icon size={20} strokeWidth={2} aria-hidden="true" />
        <span>{message}</span>
      </span>
      {onDismiss && (
        <button
          type="button"
          className="ix-icon-btn"
          style={{ position: 'static' }}
          aria-label="Dismiss message"
          onClick={onDismiss}
        >
          <X size={18} strokeWidth={2} />
        </button>
      )}
    </div>
  )
}
