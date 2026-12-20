import { useState } from 'react'\nimport type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createAlert, type AlertRecord } from '../lib/api'

export default function SendAlertPage() {
  const [source, setSource] = useState('dashboard')
  const [message, setMessage] = useState('')
  const [result, setResult] = useState<AlertRecord | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setResult(null)
    setSaving(true)
    try {
      setResult(await createAlert({ source: source.trim() || 'dashboard', text: message.trim() }))
      setMessage('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send this alert.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="page-stack narrow-page">
    <section className="page-heading"><div className="page-eyebrow"><span /> ALERT COMPOSER</div><h1>Send an alert</h1><p>Submit a notification and let Intima-X classify, filter and route it.</p></section>
    <div className="composer-layout">
      <form className="panel composer-panel" onSubmit={submit}>
        <div className="form-section-title"><span className="form-step">01</span><div><h2>Alert details</h2><p>Tell us what needs attention.</p></div></div>
        <label className="field-label" htmlFor="alert-source">Source</label><input id="alert-source" className="app-input" value={source} onChange={(event) => setSource(event.target.value)} maxLength={100} placeholder="e.g. monitoring-service" required />
        <label className="field-label" htmlFor="alert-message">Notification message</label><textarea id="alert-message" className="app-input app-textarea" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={10000} placeholder="Describe the event or update..." required />
        <div className="input-hint"><span>Be clear and specific for better classification.</span><span>{message.length}/10,000</span></div>
        {error && <div className="form-alert-error" role="alert">{error}</div>}
        {result && <div className="form-result" role="status"><div className="result-check">✓</div><div><strong>Alert processed successfully</strong><p>Priority: <b>{result.urgency}</b> · Status: <b>{result.status}</b>{result.delivered_via ? ` · Channel: ${result.delivered_via}` : ''}</p><Link to="/app/alerts">View alert history →</Link></div></div>}
        <div className="composer-actions"><span><i /> Delivery channels are currently simulated</span><button className="primary-action" type="submit" disabled={saving || !message.trim()}>{saving ? 'Processing...' : 'Process alert'} <span>→</span></button></div>
      </form>
      <aside className="composer-aside"><div className="aside-illustration"><div className="aside-orbit" /><span className="aside-bell">♧</span><span className="aside-spark">✦</span></div><span className="panel-kicker">THE INTIMA-X PIPELINE</span><h3>One alert.<br /><span>Handled with care.</span></h3><div className="pipeline-steps"><div><i>1</i><span><strong>Classify urgency</strong><small>Critical, high, normal or low</small></span></div><div><i>2</i><span><strong>Reduce noise</strong><small>Check duplicates and quiet hours</small></span></div><div><i>3</i><span><strong>Route delivery</strong><small>Try the configured channel chain</small></span></div></div></aside>
    </div>
  </div>
}
