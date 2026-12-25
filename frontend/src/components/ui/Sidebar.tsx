import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { BellMotif } from './BellMotif'

export type SidebarNavItem = {
  to: string
  label: string
  icon: ReactNode
  end?: boolean
}

type SidebarProps = {
  items: SidebarNavItem[]
  open: boolean
  onClose: () => void
}

export function Sidebar({ items, open, onClose }: SidebarProps) {
  return (
    <>
      <aside className={`app-sidebar ${open ? 'sidebar-open' : ''}`} aria-label="Workspace">
        <NavLink to="/" className="dashboard-brand" onClick={onClose}>
          <BellMotif size="sm" />
          <span>
            intima<span className="brand-accent">-x</span>
          </span>
        </NavLink>
        <div className="sidebar-label">Workspace</div>
        <nav className="sidebar-nav" aria-label="Workspace navigation">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="sidebar-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && (
        <button
          type="button"
          className="mobile-scrim"
          aria-label="Close navigation menu"
          onClick={onClose}
        />
      )}
    </>
  )
}
