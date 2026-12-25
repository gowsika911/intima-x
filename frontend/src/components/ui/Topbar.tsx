import { Menu, LogOut } from 'lucide-react'
import { Button } from './Button'
import { STRINGS } from '../../content/strings'

type TopbarProps = {
  title: string
  subtitle?: string
  email?: string
  apiOnline: boolean
  menuOpen: boolean
  onToggleMenu: () => void
  onSignOut: () => void
}

export function Topbar({
  title,
  subtitle,
  email,
  apiOnline,
  menuOpen,
  onToggleMenu,
  onSignOut,
}: TopbarProps) {
  const displayName = email ? email.split('@')[0] : 'Workspace'
  return (
    <header className="app-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button
          type="button"
          className="mobile-menu-button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={onToggleMenu}
        >
          <Menu size={20} strokeWidth={2} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          <span style={{ color: 'var(--ix-text-soft)' }}>Workspace</span>
          <span style={{ color: 'var(--ix-text-soft)' }}>/</span>
          <strong style={{ color: 'var(--ix-navy)' }}>{title}</strong>
          {subtitle && (
            <span className="ix-sr-only">{subtitle}</span>
          )}
        </div>
      </div>

      <div className="topbar-actions">
        <span className={apiOnline ? 'system-live' : 'system-live checking'}>
          <i aria-hidden="true" />
          {apiOnline ? 'API connected' : 'Checking API'}
        </span>
        <div className="topbar-divider" />
        <div className="profile-menu">
          <span className="profile-copy">
            <strong>{displayName}</strong>
            <small>{email || 'Signed in'}</small>
          </span>
          <Button variant="outline" size="sm" onClick={onSignOut}>
            <LogOut size={16} strokeWidth={2} aria-hidden="true" />
            {STRINGS.nav.signOut}
          </Button>
        </div>
      </div>
    </header>
  )
}
