import { useEffect, useState } from 'react'
import { getAlerts, getDeliveryAttempts, type AlertRecord, type DeliveryAttempt } from '../lib/api'

type DeliveryRow = DeliveryAttempt & { alert: AlertRecord }
function dateLabel(value: string) { return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) }

export default function DeliveriesPage() {
  const [rows, setRows] = useState<DeliveryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getAlerts({ limit: 100 }).then(async (alerts) => {
      const attempts = await Promise.all(alerts.map(async (alert) => {
        try { return (await getDeliveryAttempts(alert.id)).map((attempt) => ({ ...attempt, alert })) }
        catch { return [] as DeliveryRow[] }
      }))
      if (active) setRows(attempts.flat().sort((a, b) => b.attempted_at.localeCompare(a.attempted_at)))
    }).catch((err: Error) => active && setError(err.message)).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])

  return <div className="page-stack">
    <section className="page-heading"><div className="page-eyebrow"><span /> DELIVERY OBSERVABILITY</div><h1>Delivery log</h1><p>Trace channel attempts and see how each notification was routed.</p></section>
    <section className="panel alerts-panel"><div className="panel-heading delivery-heading"><div><span className="panel-kicker">CHANNEL ACTIVITY</span><h2>Delivery attempts</h2><p>Every recorded attempt, newest first</p></div><span className="delivery-count">{rows.length} attempts</span></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <div className="table-loading"><span className="loading-orb" /> Loading delivery history...</div> : rows.length === 0 ? <div className="empty-state"><span className="empty-icon">↗</span><strong>No delivery attempts yet</strong><p>Delivery activity will appear here after you process an alert.</p></div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Alert</th><th>Channel</th><th>Result</th><th>Attempted at</th><th>Details</th></tr></thead><tbody>{rows.map((row, index) => <tr key={`${row.alert.id}-${row.channel}-${index}`}><td><div className="alert-cell"><span className={`urgency-mark urgency-${row.alert.urgency}`} /><span><strong>{row.alert.text}</strong><small>Alert #{row.alert.id}</small></span></div></td><td><span className="channel-chip">{row.channel}</span></td><td><span className={`status-pill status-${row.status}`}><i />{row.status}</span></td><td className="muted-cell">{dateLabel(row.attempted_at)}</td><td className="muted-cell">{row.error || '—'}</td></tr>)}</tbody></table></div>}
    </section>
    <p className="simulation-note"><span>i</span> Intima-X currently records simulated delivery attempts. Live provider integrations are planned for a later phase.</p>
  </div>
}
