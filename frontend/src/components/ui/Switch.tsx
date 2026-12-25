import { useId } from 'react'

type SwitchProps = {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  id?: string
}

export function Switch({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  id,
}: SwitchProps) {
  const autoId = useId()
  const switchId = id ?? autoId

  return (
    <div className="ix-switch-row">
      <label className="ix-switch-copy" htmlFor={switchId}>
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </label>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        className="ix-switch"
        onClick={() => onChange(!checked)}
      >
        <span className="ix-switch-thumb" aria-hidden="true" />
      </button>
    </div>
  )
}
