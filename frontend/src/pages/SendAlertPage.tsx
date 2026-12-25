import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Send } from 'lucide-react'
import {
  Badge,
  BellMotif,
  Button,
  Card,
  Input,
  PageHeader,
  Toast,
} from '../components/ui'
import { STRINGS } from '../content/strings'
import {
  createAlert,
  getDeliveryAttempts,
  type AlertRecord,
  type DeliveryAttempt,
} from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

type AttemptRow = Omit<DeliveryAttempt, 'alert'>

export default function SendAlertPage() {
  useDocumentMeta(
    'Send alert | Intima-X',
    'Submit an alert to classify urgency, check duplicates, apply quiet hours, and trace channel delivery attempts.',
  )

  const [source, setSource] = useState('monitoring')
  const [text, setText] = useState('')
  const [receivedAt, setReceivedAt] = useState('')
  const [simulateFailures, setSimulateFailures] = useState<string[]>([])
  const [result, setResult] = useState<AlertRecord | null>(null)
  const [attempts, setAttempts] = useState<AttemptRow[]>([])
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function toggleFailure(channel: string) {
    setSimulateFailures((prev) =>
      prev.includes(channel) ? prev.filter((item) => item !== channel) : [...prev, channel],
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setToast('')
    if (!text.trim()) {
      setError('Enter an alert message before sending.')
      return
    }
    setSubmitting(true)
    try {
      const created = await createAlert({
        source: source.trim() || 'dashboard',
        text: text.trim(),
        received_at: receivedAt ? new Date(receivedAt).toISOString() : undefined,
        simulate_failures: simulateFailures,
      })
      setResult(created)
      setText('')
      setToast(STRINGS.toasts.alertSent)
      const list = await getDeliveryAttempts(created.id).catch(() => [])
      setAttempts(list)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send alert. Verify the API is running and try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title={STRINGS.nav.sendAlert}
        subtitle="Submit an alert and inspect classification, suppression, and delivery attempts."
      />

      {toast && <Toast kind="success" message={toast} onDismiss={() => setToast('')} />}
      {error && <Toast kind="error" message={error} onDismiss={() => setError('')} />}

      <div className="ix-ws-split">
        <Card>
          <form className="ix-ws-form" onSubmit={handleSubmit} noValidate>
            <Input
              label="Source"
              value={source}
              onChange={(event) => setSource(event.target.value)}
              maxLength={100}
              placeholder="monitoring"
              required
            />

            <div className="ix-field">
              <label className="ix-label" htmlFor="send-alert-text">
                Alert message
              </label>
              <textarea
                id="send-alert-text"
                className="ix-textarea"
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={10000}
                placeholder="Describe the incident or notification"
                required
              />
              <span className="ix-field-hint">
                Supports English, Tamil, and Tanglish text ({text.length}/10,000).
              </span>
            </div>

            <Input
              label="Received time (optional)"
              type="datetime-local"
              value={receivedAt}
              onChange={(event) => setReceivedAt(event.target.value)}
              hint="Leave blank to use the current server time."
            />

            <div className="ix-field">
              <span className="ix-label">Simulate channel failures (optional)</span>
              <div className="ix-chips">
                {(['push', 'sms', 'email'] as const).map((ch) => {
                  const active = simulateFailures.includes(ch)
                  return (
                    <button
                      key={ch}
                      type="button"
                      className="ix-chip"
                      aria-pressed={active}
                      onClick={() => toggleFailure(ch)}
                    >
                      Fail {STRINGS.channel[ch]}
                    </button>
                  )
                })}
              </div>
              <span className="ix-field-hint">
                Test fallback routing or failed-alert retry by simulating channel errors.
              </span>
            </div>

            <Button type="submit" size="lg" loading={submitting}>
              <Send size={18} strokeWidth={2} aria-hidden="true" />
              {submitting ? 'Sending alert' : 'Send alert'}
            </Button>
          </form>
        </Card>

        <Card strong>
          <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
            Routing result
          </h2>

          {!result ? (
            <div className="ix-state-box" style={{ padding: '32px 16px' }}>
              <BellMotif size="md" />
              <h3>Ready to process</h3>
              <p>
                Submit the form to see urgency classification, matched rule or model,
                delivery status, and the attempt timeline.
              </p>
            </div>
          ) : (
            <div className="ix-ws-stack" style={{ gap: 16 }}>
              <div className="ix-sim-item">
                <div className="ix-sim-item-copy">
                  <strong>Alert #{result.id}</strong>
                  <small>{result.text}</small>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Badge variant={result.urgency} />
                  <Badge variant={result.status} />
                </div>
              </div>

              <div className="ix-ws-two-col">
                <div className="ix-sim-item" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <small style={{ color: 'var(--ix-text-soft)' }}>Classifier path</small>
                  <strong>
                    {result.matched_rule
                      ? result.matched_rule
                      : result.needs_ml
                        ? 'Conservative fallback'
                        : 'ML / Ollama'}
                  </strong>
                </div>
                <div className="ix-sim-item" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  <small style={{ color: 'var(--ix-text-soft)' }}>Delivered channel</small>
                  <strong>
                    {result.delivered_via
                      ? STRINGS.channel[result.delivered_via as keyof typeof STRINGS.channel] ??
                        result.delivered_via
                      : 'None'}
                  </strong>
                </div>
              </div>

              <div>
                <h3 style={{ margin: '0 0 8px', fontSize: 14, color: 'var(--ix-navy)' }}>
                  Delivery attempt timeline
                </h3>
                {attempts.length === 0 ? (
                  <p className="ix-field-hint" style={{ margin: 0 }}>
                    No delivery attempts recorded (alert was held, suppressed, or queued for digest).
                  </p>
                ) : (
                  <div className="ix-sim-lanes">
                    {attempts.map((att, idx) => (
                      <div className="ix-sim-item" key={`${att.channel}-${idx}`}>
                        <div className="ix-sim-item-copy">
                          <strong>
                            {STRINGS.channel[att.channel as keyof typeof STRINGS.channel] ??
                              att.channel}
                          </strong>
                          <small>{att.error || 'Delivered cleanly'}</small>
                        </div>
                        <Badge variant={att.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Link to="/app/alerts" className="ix-btn ix-btn-outline ix-btn-sm">
                Open Alerts
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
