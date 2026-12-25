import { useId } from 'react'
import type { SelectHTMLAttributes } from 'react'

export type SelectOption = {
  value: string
  label: string
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  options: SelectOption[]
  error?: string
}

export function Select({ label, options, error, id, className = '', ...rest }: SelectProps) {
  const autoId = useId()
  const selectId = id ?? autoId
  const errorId = error ? `${selectId}-error` : undefined

  return (
    <div className="ix-field">
      <label className="ix-label" htmlFor={selectId}>
        {label}
      </label>
      <select
        id={selectId}
        className={`ix-select ${error ? 'ix-input-error' : ''} ${className}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={errorId}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <span id={errorId} className="ix-field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
