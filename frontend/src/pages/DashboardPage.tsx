import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAlerts, getMetrics, type AlertRecord, type DashboardMetrics } from '../lib/api'

function formatTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
}
function StatusPill({ value }: { value: string }) {
  return <span className={`status-pill status-${value}`}><i />{value}</span>
}
function MetricIcon({ children }: { children: string }) {
  return <span className="metric-icon">{children}</span>
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [alerts, setAlerts] = useState<AlertRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getMetrics(), getAlerts({ limit: 8 })])
      .then(([metricData, alertData]) => {
        if (!active) return
        setMetrics(metricData)
        setAlerts(alertData)
        setUpdatedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
      })
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  const urgencyCounts = useMemo(() => {
    const counts = { critical: 0, high: 0, normal: 0, low: 0 }
    alerts.forEach((alert) => { counts[alert.urgency] += 1 })
    return counts
  }, [alerts])
  const maxUrgency = Math.max(1, ...Object.values(urgencyCounts))

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div><div className="page-eyebrow"><span /> YOUR COMMAND CENTER</div><h1>Good to see you.</h1><p>Here’s what’s happening across your notifications.</p></div>
        <Link to="/app/send" className="primary-action"><span>＋</span> Send an alert</Link>
      </section>
      {error && <div className="inline-error" role="alert">{error} <button onClick={() => window.location.reload()}>Try again</button></div>}
      <section className="metric-grid" aria-label="Notification metrics">
        <article className="metric-card metric-featured"><div className="metric-top"><span>Total alerts</span><MetricIcon>◫</MetricIcon></div><strong>{loading ? '—' : metrics?.total_alerts.toLocaleString() ?? '0'}</strong><div className="metric-foot"><span className="metric-neutral-dot" /> All alerts received</div><div className="metric-card-glow" /></article>
        <article className="metric-card"><div className="metric-top"><span>Delivery success</span><MetricIcon>✓</MetricIcon></div><strong>{loading ? '—' : !metrics || metrics.delivery_success_pct === null ? '—' : `${metrics.delivery_success_pct}%`}</strong><div className="metric-foot">Based on completed deliveries</div></article>
        <article className="metric-card"><div className="metric-top"><span>Noise reduction</span><MetricIcon>⌁</MetricIcon></div><strong>{loading ? '—' : `${metrics?.noise_reduction_pct ?? 0}%`}</strong><div className="metric-foot">Duplicates and quiet-hour holds</div></article>
        <article className="metric-card"><div className="metric-top"><span>Fallbacks used</span><MetricIcon>↗</MetricIcon></div><strong>{loading ? '—' : metrics?.fallbacks_used.toLocaleString() ?? '0'}</strong><div className="metric-foot">Backup channels activated</div></article>
      </section>
      <section className="dashboard-grid">
        <article className="panel recent-panel"><div className="panel-heading"><div><span className="panel-kicker">ACTIVITY</span><h2>Recent alerts</h2><p>Your latest notification events</p></div><Link to="/app/alerts" className="text-link">View all <span>→</span></Link></div>
          {loading ? <div className="table-loading"><span className="loading-orb" /> Loading your alerts...</div> : alerts.length === 0 ? <div className="empty-state"><span className="empty-icon">◫</span><strong>No alerts yet</strong><p>Send your first alert to see the notification pipeline in action.</p><Link to="/app/send" className="text-link">Create an alert →</Link></div> : <div className="recent-list">{alerts.slice(0, 6).map((alert) => <div className="recent-item" key={alert.id}><span className={`urgency-mark urgency-${alert.urgency}`} /><div className="recent-copy"><strong>{alert.text}</strong><small>{alert.source} · {formatTime(alert.received_at)}</small></div><StatusPill value={alert.status} /></div>)}</div>}
        </article>
        <article className="panel urgency-panel"><div className="panel-heading"><div><span className="panel-kicker">PRIORITY MIX</span><h2>Urgency overview</h2><p>Latest alerts by priority</p></div><span className="panel-mini-icon">◉</span></div>
          {loading ? <div className="table-loading">Loading...</div> : alerts.length === 0 ? <div className="chart-empty">Your urgency breakdown will appear here once alerts arrive.</div> : <div className="urgency-chart">{(Object.entries(urgencyCounts) as [keyof typeof urgencyCounts, number][]).map(([key, value]) => <div className="urgency-row" key={key}><div className="urgency-label"><span className={`urgency-mark urgency-${key}`} />{key}<strong>{value}</strong></div><div className="urgency-track"><span className={`urgency-bar bar-${key}`} style={{ width: `${(value / maxUrgency) * 100}%` }} /></div></div>)}</div>}
          <div className="panel-bottom-note"><span className="note-check">✓</span> Critical alerts bypass quiet hours</div>
        </article>
      </section>
      <div className="dashboard-bottomline"><span>Data from your Intima-X workspace</span><span>{updatedAt ? `Last synced at ${updatedAt}` : 'Waiting for API data'}</span></div>
    </div>
  )
}
