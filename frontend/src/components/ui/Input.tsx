import { useId } from 'react'
import type { InputHTMLAttributes } from 'react'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
}

export function Input({
  label,
  hint,
  error,
  id,
  className = '',
  ...rest
}: InputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className="ix-field">
      <label className="ix-label" htmlFor={inputId}>
        {label}
      </label>
      <div className="ix-input-wrap">
        <input
          id={inputId}
          className={`ix-input ${error ? 'ix-input-error' : ''} ${className}`.trim()}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
      </div>
      {error && (
        <span id={errorId} className="ix-field-error" role="alert">
          {error}
        </span>
      )}
      {hint && !error && (
        <span id={hintId} className="ix-field-hint">
          {hint}
        </span>
      )}
    </div>
  )
}
