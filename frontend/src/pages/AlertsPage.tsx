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
  const [feedbackAlert, setFeedbackAlert] = useState<AlertRecord | null>(null)
  const [feedbackUrgency, setFeedbackUrgency] = useState<AlertRecord['urgency']>('normal')
  const [feedbackComment, setFeedbackComment] = useState('')
  const [feedbackError, setFeedbackError] = useState('')

  useEffect(() => {
    let active = true
    getAlerts({ urgency: filter === 'all' ? undefined : filter, limit: 200 })
      .then((data) => active && setAlerts(data))
      .catch((err: Error) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => { active = false }
  }, [filter])

  function openFeedbackModal(alert: AlertRecord) {
    setFeedbackAlert(alert)
    setFeedbackUrgency(alert.latest_feedback?.corrected_urgency ?? alert.urgency)
    setFeedbackComment(alert.latest_feedback?.comment ?? '')
    setFeedbackError('')
  }

  async function submitFeedbackForm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!feedbackAlert) return
    const targetId = feedbackAlert.id
    setBusyId(targetId); setFeedbackError(''); setError(''); setNotice('')
    try {
      const saved = await submitAlertFeedback(targetId, feedbackUrgency, feedbackComment)
      setAlerts((items) =>
        items.map((item) => item.id === targetId ? { ...item, latest_feedback: saved } : item),
      )
      setNotice('Urgency correction saved for alert #' + targetId + ' (' + saved.corrected_urgency + ').')
      setFeedbackAlert(null)
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Could not save urgency feedback.')
    } finally { setBusyId(null) }
  }

  async function runAction(id: number, action: 'acknowledge' | 'retry') {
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
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The alert action could not be completed.')
    } finally { setBusyId(null) }
  }

  return <div className="page-stack">
    <section className="page-heading page-heading-row"><div><div className="page-eyebrow"><span /> NOTIFICATION STREAM</div><h1>All alerts</h1><p>Review every notification processed by your workspace.</p></div><Link to="/app/send" className="primary-action">＋ Send alert</Link></section>
    <section className="panel alerts-panel">
      <div className="filter-bar"><div className="filter-tabs" role="group" aria-label="Filter alerts by urgency">{filters.map((item) => <button key={item} className={filter === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => { setLoading(true); setError(''); setFilter(item) }}>{item === 'all' ? 'All priorities' : item}</button>)}</div><span className="result-count">{loading ? 'Loading...' : alerts.length + (alerts.length === 1 ? ' alert' : ' alerts')}</span></div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {notice && <div className="form-result compact-result" role="status">{notice}</div>}
      {loading ? <div className="table-loading"><span className="loading-orb" /> Loading alert history...</div> : alerts.length === 0 ? <div className="empty-state"><span className="empty-icon">◉</span><strong>No matching alerts</strong><p>Try another priority or send a new alert.</p><Link to="/app/send" className="text-link">Send an alert →</Link></div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Notification</th><th>Priority</th><th>Status</th><th>Source</th><th>Received</th><th>Actions</th></tr></thead><tbody>{alerts.map((alert) => <tr key={alert.id}>
        <td><div className="alert-cell"><span className={'urgency-mark urgency-' + alert.urgency} /><span><strong>{alert.text}</strong><small>Alert #{alert.id}{alert.acknowledged_at ? ' · Acknowledged' : ''}{alert.latest_feedback ? ' · Corrected to ' + alert.latest_feedback.corrected_urgency : ''}</small></span></div></td>
        <td><span className={'priority-text priority-' + alert.urgency}>{alert.urgency}</span></td>
        <td><StatusPill value={alert.status} /></td><td className="muted-cell">{alert.source}</td><td className="muted-cell">{dateLabel(alert.received_at)}</td>
        <td><div className="alert-actions">
          {!alert.acknowledged_at && <button className="text-link" disabled={busyId === alert.id} onClick={() => void runAction(alert.id, 'acknowledge')}>Acknowledge</button>}
          {alert.status === 'failed' && <button className="text-link" disabled={busyId === alert.id} onClick={() => void runAction(alert.id, 'retry')}>Retry</button>}
          <button className="text-link" disabled={busyId === alert.id} onClick={() => openFeedbackModal(alert)}>
            {alert.latest_feedback ? 'Update urgency' : 'Correct urgency'}
          </button>
        </div></td>
      </tr>)}</tbody></table></div>}
    </section>
    {feedbackAlert && <div className="feedback-modal-backdrop" role="presentation" onClick={() => setFeedbackAlert(null)}>
      <div className="feedback-modal" role="dialog" aria-modal="true" aria-labelledby="feedback-modal-title" onClick={(event) => event.stopPropagation()}>
        <div className="feedback-modal-head">
          <div>
            <div className="page-eyebrow"><span /> URGENCY FEEDBACK</div>
            <h2 id="feedback-modal-title">Correct alert #{feedbackAlert.id} urgency</h2>
          </div>
          <button type="button" className="text-link" onClick={() => setFeedbackAlert(null)} aria-label="Close feedback dialog">Close</button>
        </div>
        <p className="feedback-modal-alert">{feedbackAlert.text}</p>
        <p className="feedback-modal-meta">Predicted urgency: <strong>{feedbackAlert.urgency}</strong></p>
        {feedbackError && <div className="inline-error" role="alert">{feedbackError}</div>}
        <form className="feedback-modal-form" onSubmit={(event) => void submitFeedbackForm(event)}>
          <label htmlFor="modal-urgency">Corrected urgency</label>
          <select id="modal-urgency" className="feedback-select feedback-modal-select" value={feedbackUrgency} onChange={(event) => setFeedbackUrgency(event.target.value as AlertRecord['urgency'])}>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
          <label htmlFor="modal-comment">Reason or context (optional)</label>
          <textarea id="modal-comment" rows={3} maxLength={500} value={feedbackComment} onChange={(event) => setFeedbackComment(event.target.value)} placeholder="Explain why this urgency level fits better" />
          <div className="feedback-modal-actions">
            <button type="button" className="secondary-action" onClick={() => setFeedbackAlert(null)}>Cancel</button>
            <button type="submit" className="primary-action" disabled={busyId === feedbackAlert.id}>
              {busyId === feedbackAlert.id ? 'Saving...' : 'Save correction'}
            </button>
          </div>
        </form>
      </div>
    </div>}
    <p className="simulation-note"><span>i</span> Delivery and retry use simulated adapters. Urgency corrections are stored with multilingual embeddings for retrieval-augmented classification.</p>
  </div>
}
