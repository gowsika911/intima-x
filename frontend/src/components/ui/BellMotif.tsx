import { Bell } from 'lucide-react'

type BellMotifProps = {
  size?: 'sm' | 'md' | 'lg'
  ringing?: boolean
  className?: string
}

const iconSizes = { sm: 18, md: 24, lg: 36 }
const boxSizes = { sm: 38, md: 56, lg: 84 }

export function BellMotif({ size = 'md', ringing = false, className = '' }: BellMotifProps) {
  const box = boxSizes[size]
  const isLogo = size === 'sm'

  return (
    <span
      className={`ix-bell-motif ${ringing && !isLogo ? 'ix-bell-ringing' : ''} ${className}`.trim()}
      style={{ width: box, height: box, flexShrink: 0 }}
      aria-hidden="true"
    >
      {!isLogo && (
        <>
          <span className="ix-bell-ring" />
          <span className="ix-bell-ring ix-bell-ring-outer" />
        </>
      )}
      <span
        style={{
          width: box,
          height: box,
          borderRadius: isLogo ? 12 : '50%',
          display: 'grid',
          placeItems: 'center',
          background: 'linear-gradient(145deg, #38BDF8 0%, #0A6CDC 100%)',
          color: '#ffffff',
          boxShadow: isLogo
            ? '0 6px 16px rgba(10, 108, 220, 0.24)'
            : '0 12px 28px rgba(10, 108, 220, 0.26)',
        }}
      >
        <Bell size={iconSizes[size]} strokeWidth={2} />
      </span>
    </span>
  )
}
