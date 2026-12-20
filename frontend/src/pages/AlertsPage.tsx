import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAlerts, type AlertRecord } from '../lib/api'

const filters = ['all', 'critical', 'high', 'normal', 'low'] as const
function StatusPill({ value }: { value: string }) { return <span className={`status-pill status-${value}`}><i />{value}</span> }
function dateLabel(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }

export default function AlertsPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('all')
  const [alerts, setAlerts] = useState<AlertRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getAlerts({ urgency: filter === 'all' ? undefined : filter, limit: 200 })
      .then((data) => active && setAlerts(data))
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [filter])

  return <div className="page-stack">
    <section className="page-heading page-heading-row"><div><div className="page-eyebrow"><span /> NOTIFICATION STREAM</div><h1>All alerts</h1><p>Review every notification processed by your workspace.</p></div><Link to="/app/send" className="primary-action">＋ Send alert</Link></section>
    <section className="panel alerts-panel"><div className="filter-bar"><div className="filter-tabs" role="group" aria-label="Filter alerts by urgency">{filters.map((item) => <button key={item} className={filter === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => { setLoading(true); setError(''); setFilter(item) }}>{item === 'all' ? 'All priorities' : item}</button>)}</div><span className="result-count">{loading ? 'Loading...' : `${alerts.length} alerts`}</span></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="table-loading"><span className="loading-orb" /> Loading alert history...</div> : alerts.length === 0 ? <div className="empty-state"><span className="empty-icon">◉</span><strong>No matching alerts</strong><p>Try another priority or send a new alert.</p><Link to="/app/send" className="text-link">Send an alert →</Link></div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Notification</th><th>Priority</th><th>Status</th><th>Source</th><th>Received</th></tr></thead><tbody>{alerts.map((alert) => <tr key={alert.id}><td><div className="alert-cell"><span className={`urgency-mark urgency-${alert.urgency}`} /><span><strong>{alert.text}</strong><small>Alert #{alert.id}</small></span></div></td><td><span className={`priority-text priority-${alert.urgency}`}>{alert.urgency}</span></td><td><StatusPill value={alert.status} /></td><td className="muted-cell">{alert.source}</td><td className="muted-cell">{dateLabel(alert.received_at)}</td></tr>)}</tbody></table></div>}
    </section>
  </div>
}
