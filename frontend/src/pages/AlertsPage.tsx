import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Send } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Table,
  Tabs,
  Toast,
  type TableColumn,
} from '../components/ui'
import { STRINGS } from '../content/strings'
import {
  acknowledgeAlert,
  getAlerts,
  retryAlert,
  submitAlertFeedback,
  type AlertRecord,
} from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

const URGENCY_OPTIONS = [
  { value: 'all', label: 'All urgencies' },
  { value: 'critical', label: STRINGS.urgency.critical },
  { value: 'high', label: STRINGS.urgency.high },
  { value: 'normal', label: STRINGS.urgency.normal },
  { value: 'low', label: STRINGS.urgency.low },
] as const

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'delivered', label: STRINGS.status.delivered },
  { value: 'held', label: STRINGS.status.held },
  { value: 'suppressed', label: STRINGS.status.suppressed },
  { value: 'failed', label: STRINGS.status.failed },
  { value: 'digest_pending', label: STRINGS.status.digest_pending },
  { value: 'digested', label: STRINGS.status.digested },
] as const

const PAGE_SIZE = 10

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default function AlertsPage() {
  useDocumentMeta(
    'Alerts | Intima-X',
    'Filter alerts by urgency or status, search messages, acknowledge, retry failed deliveries, and submit urgency feedback.',
  )

  const [urgencyFilter, setUrgencyFilter] = useState<(typeof URGENCY_OPTIONS)[number]['value']>('all')
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_OPTIONS)[number]['value']>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [alerts, setAlerts] = useState<AlertRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)

  const [feedbackAlert, setFeedbackAlert] = useState<AlertRecord | null>(null)
  const [feedbackUrgency, setFeedbackUrgency] = useState<AlertRecord['urgency']>('normal')
  const [feedbackComment, setFeedbackComment] = useState('')
  const [feedbackError, setFeedbackError] = useState('')

  const fetchAlerts = useCallback(() => {
    return getAlerts({
      urgency: urgencyFilter === 'all' ? undefined : urgencyFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
      limit: 200,
    })
      .then((data) => {
        setAlerts(data)
        setPage(1)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [urgencyFilter, statusFilter])

  const loadAlerts = useCallback(() => {
    setLoading(true)
    setError('')
    void fetchAlerts()
  }, [fetchAlerts])

  useEffect(() => {
    void fetchAlerts()
  }, [fetchAlerts])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return alerts
    return alerts.filter(
      (a) =>
        a.text.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        String(a.id).includes(q),
    )
  }, [alerts, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  async function handleAcknowledge(id: number) {
    setBusyId(id)
    setError('')
    setToast('')
    try {
      const updated = await acknowledgeAlert(id)
      setAlerts((items) => items.map((item) => (item.id === id ? updated : item)))
      setToast(STRINGS.toasts.alertAcknowledged)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to acknowledge alert.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleRetry(id: number) {
    setBusyId(id)
    setError('')
    setToast('')
    try {
      const updated = await retryAlert(id)
      setAlerts((items) => items.map((item) => (item.id === id ? updated : item)))
      setToast(STRINGS.toasts.alertRetried)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to retry delivery.')
    } finally {
      setBusyId(null)
    }
  }

  function openFeedback(alert: AlertRecord) {
    setFeedbackAlert(alert)
    setFeedbackUrgency(alert.latest_feedback?.corrected_urgency ?? alert.urgency)
    setFeedbackComment(alert.latest_feedback?.comment ?? '')
    setFeedbackError('')
  }

  async function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!feedbackAlert) return
    const targetId = feedbackAlert.id
    setBusyId(targetId)
    setFeedbackError('')
    setToast('')
    try {
      const saved = await submitAlertFeedback(targetId, feedbackUrgency, feedbackComment)
      setAlerts((items) =>
        items.map((item) => (item.id === targetId ? { ...item, latest_feedback: saved } : item)),
      )
      setFeedbackAlert(null)
      setToast(STRINGS.toasts.feedbackSaved)
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Unable to save urgency correction.')
    } finally {
      setBusyId(null)
    }
  }

  const columns: TableColumn<AlertRecord>[] = [
    {
      key: 'alert',
      header: 'Alert',
      render: (row) => (
        <div>
          <span className="ix-truncate" title={row.text} style={{ fontWeight: 600 }}>
            {row.text}
          </span>
          <small style={{ color: 'var(--ix-text-soft)' }}>
            #{row.id} · {row.source}
            {row.acknowledged_at ? ' · Acknowledged' : ''}
            {row.latest_feedback ? ` · Corrected to ${row.latest_feedback.corrected_urgency}` : ''}
          </small>
        </div>
      ),
    },
    {
      key: 'urgency',
      header: 'Urgency',
      render: (row) => <Badge variant={row.urgency} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={row.status} />,
    },
    {
      key: 'received',
      header: 'Received',
      align: 'right',
      render: (row) => (
        <span className="ix-tabular" style={{ color: 'var(--ix-text-soft)' }}>
          {dateLabel(row.received_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
          {!row.acknowledged_at && (
            <Button
              variant="outline"
              size="sm"
              disabled={busyId === row.id}
              onClick={() => void handleAcknowledge(row.id)}
            >
              Acknowledge
            </Button>
          )}
          {row.status === 'failed' && (
            <Button
              variant="outline"
              size="sm"
              disabled={busyId === row.id}
              onClick={() => void handleRetry(row.id)}
            >
              Retry
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={busyId === row.id}
            onClick={() => openFeedback(row)}
          >
            {row.latest_feedback ? 'Update urgency' : 'Correct urgency'}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title={STRINGS.nav.alerts}
        subtitle="Filter alerts, acknowledge critical incidents, retry failed deliveries, and record urgency corrections."
        action={
          <Link to="/app/send" className="ix-btn ix-btn-primary">
            <Send size={18} strokeWidth={2} aria-hidden="true" />
            {STRINGS.nav.sendAlert}
          </Link>
        }
      />

      {toast && <Toast kind="success" message={toast} onDismiss={() => setToast('')} />}

      <Card>
        <div className="ix-ws-stack" style={{ gap: 16 }}>
          <div className="ix-ws-toolbar">
            <Tabs
              options={URGENCY_OPTIONS}
              value={urgencyFilter}
              onChange={(val) => setUrgencyFilter(val)}
              ariaLabel="Filter alerts by urgency"
            />
            <div style={{ width: 'min(100%, 260px)' }}>
              <Input
                label="Search alerts"
                placeholder="Filter by message or source"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
              />
            </div>
          </div>

          <Tabs
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            ariaLabel="Filter alerts by status"
          />

          {error ? (
            <ErrorState description={error} onRetry={loadAlerts} />
          ) : loading ? (
            <div className="ix-ws-stack" style={{ gap: 12 }}>
              <Skeleton height={48} />
              <Skeleton height={48} />
              <Skeleton height={48} />
            </div>
          ) : pageRows.length === 0 ? (
            <EmptyState
              title={STRINGS.empty.alertsTitle}
              description={STRINGS.empty.alertsBody}
              action={
                <Link to="/app/send" className="ix-btn ix-btn-primary">
                  {STRINGS.empty.alertsCta}
                </Link>
              }
            />
          ) : (
            <>
              <Table
                rows={pageRows}
                columns={columns}
                rowKey={(row) => row.id}
                caption="Alerts table"
              />
              <div className="ix-ws-toolbar">
                <span className="ix-field-hint ix-tabular">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1} to{' '}
                  {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </Card>

      <Modal
        open={Boolean(feedbackAlert)}
        title={feedbackAlert ? `Correct urgency for alert #${feedbackAlert.id}` : 'Correct urgency'}
        onClose={() => setFeedbackAlert(null)}
      >
        {feedbackAlert && (
          <form className="ix-ws-form" onSubmit={submitFeedback}>
            <div className="ix-sim-item">
              <div className="ix-sim-item-copy">
                <strong>{feedbackAlert.text}</strong>
                <small>Predicted urgency: {STRINGS.urgency[feedbackAlert.urgency]}</small>
              </div>
            </div>

            <Select
              label="Corrected urgency"
              value={feedbackUrgency}
              onChange={(event) => setFeedbackUrgency(event.target.value as AlertRecord['urgency'])}
              options={[
                { value: 'critical', label: STRINGS.urgency.critical },
                { value: 'high', label: STRINGS.urgency.high },
                { value: 'normal', label: STRINGS.urgency.normal },
                { value: 'low', label: STRINGS.urgency.low },
              ]}
            />

            <div className="ix-field">
              <label className="ix-label" htmlFor="feedback-modal-comment">
                Reason (optional)
              </label>
              <textarea
                id="feedback-modal-comment"
                className="ix-textarea"
                rows={3}
                maxLength={500}
                value={feedbackComment}
                onChange={(event) => setFeedbackComment(event.target.value)}
                placeholder="Explain why this urgency fits better"
              />
            </div>

            {feedbackError && <Toast kind="error" message={feedbackError} />}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <Button variant="outline" onClick={() => setFeedbackAlert(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={busyId === feedbackAlert.id}>
                Save correction
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
