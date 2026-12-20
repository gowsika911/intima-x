import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { clearAccessToken, getProfile, type UserProfile } from '../lib/api'

const navItems = [
  { to: '/app', label: 'Overview', icon: '◫', end: true },
  { to: '/app/send', label: 'Send alert', icon: '＋' },
  { to: '/app/alerts', label: 'All alerts', icon: '◉' },
  { to: '/app/deliveries', label: 'Delivery log', icon: '↗' },
  { to: '/app/settings', label: 'Settings', icon: '⚙' },
]

const pageNames: Record<string, string> = {
  '/app': 'Overview',
  '/app/send': 'Send alert',
  '/app/alerts': 'All alerts',
  '/app/deliveries': 'Delivery log',
  '/app/settings': 'Settings',
}

export default function DashboardLayout() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    getProfile().then(setProfile).catch(() => {
      clearAccessToken()
      navigate('/login', { replace: true })
    })
  }, [navigate])

  function logout() {
    clearAccessToken()
    navigate('/login', { replace: true })
  }

  const pageTitle = pageNames[location.pathname] || 'Workspace'
  const initials = profile?.email.slice(0, 1).toUpperCase() || 'U'

  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <NavLink to="/" className="dashboard-brand" onClick={() => setMenuOpen(false)}>
          <span className="dashboard-brand-mark"><svg viewBox="0 0 40 40" fill="none"><path d="M11.5 27.5h17c-2.1-2.2-2.8-4.8-2.8-9.2 0-3.8-2.2-6.5-5.7-6.5s-5.7 2.7-5.7 6.5c0 4.4-.7 7-2.8 9.2Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><path d="M17 31c.5 1.4 1.5 2.1 3 2.1s2.5-.7 3-2.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg></span>
          <span>intima<span className="brand-accent">-x</span></span>
        </NavLink>
        <div className="sidebar-workspace"><span className="workspace-avatar">I</span><span><strong>Personal workspace</strong><small>Notification control</small></span><span className="workspace-chevron">⌄</span></div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMenuOpen(false)} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}><span className="sidebar-icon">{item.icon}</span><span>{item.label}</span>{item.to === '/app/alerts' && <span className="nav-link-arrow">›</span>}</NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-spark">✦</span><strong>Stay in control</strong><p>Your alerts, organized around what matters.</p><span className="help-status"><i /> Workspace overview</span></div>
          <button className="sidebar-home" onClick={() => navigate('/')}>← <span>Back to website</span></button>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="app-main">
        <header className="app-topbar">
          <button className="mobile-menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">☰</button>
          <div className="topbar-breadcrumb"><span>Workspace</span><b>/</b><strong>{pageTitle}</strong></div>
          <div className="topbar-actions"><span className={profile ? "system-live" : "system-live checking"}><i /> {profile ? "Account verified" : "Checking session"}</span><div className="topbar-divider" /><div className="profile-menu"><span className="profile-avatar">{initials}</span><span className="profile-copy"><strong>{profile?.email.split('@')[0] || 'Loading...'}</strong><small>Workspace owner</small></span><button className="logout-button" onClick={logout}>Log out</button></div></div>
        </header>
        <main className="app-content"><Outlet /></main>
        <footer className="app-footer"><span>© 2026 Intima-X</span><span>Intelligent notification management</span><span className="footer-live"><i /> Private workspace session</span></footer>
      </div>
    </div>
  )
}
