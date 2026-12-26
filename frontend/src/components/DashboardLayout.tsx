import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bell,
  LayoutDashboard,
  MessageSquareText,
  Send,
  Settings,
  SlidersHorizontal,
  Webhook,
} from 'lucide-react'
import { Sidebar, Topbar, type SidebarNavItem } from './ui'
import { STRINGS } from '../content/strings'
import { clearAccessToken, getProfile, type UserProfile } from '../lib/api'

const navItems: SidebarNavItem[] = [
  { to: '/app', label: STRINGS.nav.overview, icon: <LayoutDashboard size={20} strokeWidth={2} />, end: true },
  { to: '/app/send', label: STRINGS.nav.sendAlert, icon: <Send size={20} strokeWidth={2} /> },
  { to: '/app/alerts', label: STRINGS.nav.alerts, icon: <Bell size={20} strokeWidth={2} /> },
  { to: '/app/deliveries', label: STRINGS.nav.deliveries, icon: <Activity size={20} strokeWidth={2} /> },
  { to: '/app/feedback', label: STRINGS.nav.feedback, icon: <MessageSquareText size={20} strokeWidth={2} /> },
  { to: '/app/rules', label: STRINGS.nav.customRules, icon: <SlidersHorizontal size={20} strokeWidth={2} /> },
  { to: '/app/webhooks', label: STRINGS.nav.webhooks, icon: <Webhook size={20} strokeWidth={2} /> },
  { to: '/app/settings', label: STRINGS.nav.settings, icon: <Settings size={20} strokeWidth={2} /> },
]

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  '/app': { title: STRINGS.nav.overview, subtitle: 'Metrics, status breakdown, and recent activity' },
  '/app/send': { title: STRINGS.nav.sendAlert, subtitle: 'Submit an alert and inspect delivery attempts' },
  '/app/alerts': { title: STRINGS.nav.alerts, subtitle: 'Filter, acknowledge, retry, and correct urgency' },
  '/app/deliveries': { title: STRINGS.nav.deliveries, subtitle: 'Channel attempts and adapter mode' },
  '/app/feedback': { title: STRINGS.nav.feedback, subtitle: 'Reviewed urgency corrections for classification' },
  '/app/rules': { title: STRINGS.nav.customRules, subtitle: 'Personal keyword rules applied before ML and Ollama' },
  '/app/webhooks': { title: STRINGS.nav.webhooks, subtitle: 'Optional ingestion endpoint and scoped API keys' },
  '/app/settings': { title: STRINGS.nav.settings, subtitle: 'Quiet hours, escalation, digest, and channels' },
}

export default function DashboardLayout() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    getProfile()
      .then(setProfile)
      .catch(() => {
        clearAccessToken()
        navigate('/login', { replace: true })
      })
  }, [navigate])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  function handleSignOut() {
    clearAccessToken()
    navigate('/login', { replace: true })
  }

  const meta = pageMeta[location.pathname] ?? { title: 'Workspace', subtitle: 'Intima-X' }

  return (
    <div className="app-shell">
      <Sidebar items={navItems} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="app-main">
        <Topbar
          title={meta.title}
          subtitle={meta.subtitle}
          email={profile?.email}
          apiOnline={Boolean(profile)}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((prev) => !prev)}
          onSignOut={handleSignOut}
        />
        <main className="app-content">
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>2026 Intima-X</span>
          <span>Account-scoped notification workspace</span>
        </footer>
      </div>
    </div>
  )
}
