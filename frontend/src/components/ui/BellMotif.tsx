import { Bell } from 'lucide-react'

type BellMotifProps = {
  size?: 'sm' | 'md' | 'lg'
  ringing?: boolean
  className?: string
}

const iconSizes = { sm: 18, md: 24, lg: 36 }
const boxSizes = { sm: 40, md: 56, lg: 84 }

export function BellMotif({ size = 'md', ringing = false, className = '' }: BellMotifProps) {
  const box = boxSizes[size]
  return (
    <span
      className={`ix-bell-motif ${ringing ? 'ix-bell-ringing' : ''} ${className}`.trim()}
      style={{ width: box, height: box }}
      aria-hidden="true"
    >
      <span className="ix-bell-ring" />
      <span className="ix-bell-ring ix-bell-ring-outer" />
      <span
        style={{
          width: box,
          height: box,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: 'linear-gradient(145deg, var(--ix-sky), var(--ix-blue))',
          color: '#ffffff',
          boxShadow: '0 10px 24px rgba(10, 108, 220, 0.25)',
        }}
      >
        <Bell size={iconSizes[size]} strokeWidth={2} />
      </span>
    </span>
  )
}
