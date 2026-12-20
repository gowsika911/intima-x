import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { acknowledgeAlert, getAlerts, retryAlert, submitAlertFeedback, type AlertRecord } from '../lib/api'

const filters = ['all', 'critical', 'high', 'normal', 'low'] as const
function StatusPill({ value }: { value: string }) { return <span className={'status-pill status-' + value}><i />{value}</span> }
function dateLabel(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }

export default function AlertsPage() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('all')
  const [alerts, setAlerts] = useState<AlertRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    getAlerts({ urgency: filter === 'all' ? undefined : filter, limit: 200 })
      .then((data) => active && setAlerts(data))
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [filter])

  async function runAction(id: number, action: 'acknowledge' | 'retry' | 'feedback', urgency?: AlertRecord['urgency']) {
    setBusyId(id); setError(''); setNotice('')
    try {
      if (action === 'acknowledge') {
        const updated = await acknowledgeAlert(id)
        setAlerts((items) => items.map((item) => item.id === id ? updated : item))
        setNotice('Alert #' + id + ' acknowledged.')
      } else if (action === 'retry') {
        const updated = await retryAlert(id)
        setAlerts((items) => items.map((item) => item.id === id ? updated : item))
        setNotice('Retry for alert #' + id + ': ' + updated.retry_result + '.')
      } else if (urgency) {
        await submitAlertFeedback(id, urgency)
        setNotice('Priority feedback saved for alert #' + id + '.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The alert action could not be completed.')
    } finally { setBusyId(null) }
  }

  return <div className="page-stack">
    <section className="page-heading page-heading-row"><div><div className="page-eyebrow"><span /> NOTIFICATION STREAM</div><h1>All alerts</h1><p>Review every notification processed by your workspace.</p></div><Link to="/app/send" className="primary-action">＋ Send alert</Link></section>
    <section className="panel alerts-panel">
      <div className="filter-bar"><div className="filter-tabs" role="group" aria-label="Filter alerts by urgency">{filters.map((item) => <button key={item} className={filter === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => { setLoading(true); setError(''); setFilter(item) }}>{item === 'all' ? 'All priorities' : item}</button>)}</div><span className="result-count">{loading ? 'Loading...' : alerts.length + ' alerts'}</span></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {notice && <div className="form-result compact-result" role="status">{notice}</div>}
      {loading ? <div className="table-loading"><span className="loading-orb" /> Loading alert history...</div> : alerts.length === 0 ? <div className="empty-state"><span className="empty-icon">◉</span><strong>No matching alerts</strong><p>Try another priority or send a new alert.</p><Link to="/app/send" className="text-link">Send an alert →</Link></div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Notification</th><th>Priority</th><th>Status</th><th>Source</th><th>Received</th><th>Actions</th></tr></thead><tbody>{alerts.map((alert) => <tr key={alert.id}>
        <td><div className="alert-cell"><span className={'urgency-mark urgency-' + alert.urgency} /><span><strong>{alert.text}</strong><small>Alert #{alert.id}{alert.acknowledged_at ? ' · Acknowledged' : ''}</small></span></div></td>
        <td><span className={'priority-text priority-' + alert.urgency}>{alert.urgency}</span></td>
        <td><StatusPill value={alert.status} /></td><td className="muted-cell">{alert.source}</td><td className="muted-cell">{dateLabel(alert.received_at)}</td>
        <td><div className="alert-actions">
          {!alert.acknowledged_at && <button className="text-link" disabled={busyId === alert.id} onClick={() => void runAction(alert.id, 'acknowledge')}>Acknowledge</button>}
          {alert.status === 'failed' && <button className="text-link" disabled={busyId === alert.id} onClick={() => void runAction(alert.id, 'retry')}>Retry</button>}
          <label className="feedback-select-label" htmlFor={'feedback-' + alert.id}>Correct priority</label>
          <select id={'feedback-' + alert.id} className="feedback-select" defaultValue="" disabled={busyId === alert.id} onChange={(event) => {
            const value = event.target.value as AlertRecord['urgency']
            if (value) void runAction(alert.id, 'feedback', value)
            event.target.value = ''
          }}><option value="">Feedback…</option><option value="critical">Critical</option><option value="high">High</option><option value="normal">Normal</option><option value="low">Low</option></select>
        </div></td>
      </tr>)}</tbody></table></div>}
    </section>
    <p className="simulation-note"><span>i</span> Delivery and retry use simulated adapters. Feedback is saved to your account and can guide later ambiguous classifications.</p>
  </div>
}
