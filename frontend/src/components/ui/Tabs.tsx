type TabOption<T extends string> = {
  value: T
  label: string
}

type TabsProps<T extends string> = {
  options: readonly TabOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
}

export function Tabs<T extends string>({ options, value, onChange, ariaLabel }: TabsProps<T>) {
  return (
    <div className="ix-chips" role="group" aria-label={ariaLabel}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className="ix-chip"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
