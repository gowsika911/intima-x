import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  Table,
  type TableColumn,
} from '../components/ui'
import { STRINGS } from '../content/strings'
import { getAlerts, type AlertRecord } from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default function FeedbackPage() {
  useDocumentMeta(
    'Feedback | Intima-X',
    'Review urgency corrections stored with pgvector embeddings for future classification guidance.',
  )

  const [items, setItems] = useState<AlertRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchFeedback = useCallback(() => {
    return getAlerts({ limit: 200 })
      .then((rows) => setItems(rows.filter((row) => Boolean(row.latest_feedback))))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const loadFeedback = useCallback(() => {
    setLoading(true)
    setError('')
    void fetchFeedback()
  }, [fetchFeedback])

  useEffect(() => {
    void fetchFeedback()
  }, [fetchFeedback])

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
            Alert #{row.id} · {row.latest_feedback?.comment || 'No comment provided'}
          </small>
        </div>
      ),
    },
    {
      key: 'change',
      header: 'Urgency change',
      render: (row) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Badge variant={row.urgency} />
          <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          <Badge variant={row.latest_feedback?.corrected_urgency ?? row.urgency} />
        </div>
      ),
    },
    {
      key: 'effect',
      header: 'Effect',
      render: () => (
        <span style={{ color: 'var(--ix-text-soft)' }}>
          Indexed in pgvector for RAG context
        </span>
      ),
    },
    {
      key: 'saved',
      header: 'Saved',
      align: 'right',
      render: (row) => (
        <span className="ix-tabular" style={{ color: 'var(--ix-text-soft)' }}>
          {row.latest_feedback ? dateLabel(row.latest_feedback.created_at) : 'Unknown'}
        </span>
      ),
    },
  ]

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title={STRINGS.nav.feedback}
        subtitle="Corrections you submit in Alerts are stored with multilingual embeddings to guide future ambiguous alerts."
        action={
          <Link to="/app/alerts" className="ix-btn ix-btn-outline">
            Open Alerts
          </Link>
        }
      />

      <Card>
        {error ? (
          <ErrorState description={error} onRetry={loadFeedback} />
        ) : loading ? (
          <div className="ix-ws-stack" style={{ gap: 12 }}>
            <Skeleton height={48} />
            <Skeleton height={48} />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title={STRINGS.empty.feedbackTitle}
            description={STRINGS.empty.feedbackBody}
            action={
              <Link to="/app/alerts" className="ix-btn ix-btn-primary">
                Review Alerts
              </Link>
            }
          />
        ) : (
          <Table
            rows={items}
            columns={columns}
            rowKey={(row) => row.id}
            caption="Reviewed urgency feedback"
          />
        )}
      </Card>
    </div>
  )
}
