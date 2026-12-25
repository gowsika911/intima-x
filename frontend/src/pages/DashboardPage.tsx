import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Bell, CheckCircle2, Filter, Send } from 'lucide-react'
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  MetricCard,
  PageHeader,
  Skeleton,
  StatusBarChart,
  Table,
  UrgencyDonutChart,
  type ChartDatum,
  type TableColumn,
} from '../components/ui'
import { STRINGS } from '../content/strings'
import { getAlerts, getMetrics, type AlertRecord, type DashboardMetrics } from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

function formatTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

const STATUS_COLORS: Record<string, string> = {
  delivered: '#059669',
  held: '#D97706',
  suppressed: '#7C3AED',
  failed: '#DC2626',
  digest_pending: '#0284C7',
  digested: '#059669',
  received: '#64748B',
}

const URGENCY_COLORS: Record<AlertRecord['urgency'], string> = {
  critical: '#DC2626',
  high: '#D97706',
  normal: '#0284C7',
  low: '#64748B',
}

export default function DashboardPage() {
  useDocumentMeta(
    'Overview | Intima-X',
    'Inspect total alerts, noise reduction, delivery success, fallback usage, and recent alert activity.',
  )

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [alerts, setAlerts] = useState<AlertRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchOverview = useCallback(() => {
    return Promise.all([getMetrics(), getAlerts({ limit: 50 })])
      .then(([metricData, alertData]) => {
        setMetrics(metricData)
        setAlerts(alertData)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const loadData = useCallback(() => {
    setLoading(true)
    setError('')
    void fetchOverview()
  }, [fetchOverview])

  useEffect(() => {
    void fetchOverview()
  }, [fetchOverview])

  const statusData = useMemo<ChartDatum[]>(() => {
    if (!metrics) return []
    return Object.entries(metrics.by_status).map(([key, value]) => ({
      name: STRINGS.status[key as keyof typeof STRINGS.status] ?? key,
      value,
      color: STATUS_COLORS[key] ?? '#0284C7',
    }))
  }, [metrics])

  const urgencyData = useMemo<ChartDatum[]>(() => {
    const counts: Record<AlertRecord['urgency'], number> = {
      critical: 0,
      high: 0,
      normal: 0,
      low: 0,
    }
    alerts.forEach((alert) => {
      counts[alert.urgency] += 1
    })
    return (Object.keys(counts) as AlertRecord['urgency'][]).map((key) => ({
      name: STRINGS.urgency[key],
      value: counts[key],
      color: URGENCY_COLORS[key],
    }))
  }, [alerts])

  const columns: TableColumn<AlertRecord>[] = [
    {
      key: 'text',
      header: 'Alert',
      render: (row) => (
        <span className="ix-truncate" title={row.text}>
          {row.text}
        </span>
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
      key: 'source',
      header: 'Source',
      render: (row) => <span style={{ color: 'var(--ix-text-soft)' }}>{row.source}</span>,
    },
    {
      key: 'received',
      header: 'Received',
      align: 'right',
      render: (row) => (
        <span className="ix-tabular" style={{ color: 'var(--ix-text-soft)' }}>
          {formatTime(row.received_at)}
        </span>
      ),
    },
  ]

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title={STRINGS.nav.overview}
        subtitle="Account-scoped notification metrics and recent routing activity."
        action={
          <Link to="/app/send" className="ix-btn ix-btn-primary">
            <Send size={18} strokeWidth={2} aria-hidden="true" />
            {STRINGS.nav.sendAlert}
          </Link>
        }
      />

      {error ? (
        <Card>
          <ErrorState description={error} onRetry={loadData} />
        </Card>
      ) : (
        <>
          <section className="ix-ws-metrics" aria-label="Workspace metrics">
            {loading ? (
              <>
                <Card><Skeleton height={88} /></Card>
                <Card><Skeleton height={88} /></Card>
                <Card><Skeleton height={88} /></Card>
                <Card><Skeleton height={88} /></Card>
              </>
            ) : (
              <>
                <MetricCard
                  label="Total alerts"
                  value={metrics?.total_alerts.toLocaleString() ?? '0'}
                  caption="All notifications received"
                  icon={<Bell size={20} strokeWidth={2} />}
                />
                <MetricCard
                  label="Noise reduction"
                  value={`${metrics?.noise_reduction_pct ?? 0}%`}
                  caption="Suppressed duplicates and held alerts"
                  icon={<Filter size={20} strokeWidth={2} />}
                />
                <MetricCard
                  label="Delivery success"
                  value={
                    metrics?.delivery_success_pct === null || metrics?.delivery_success_pct === undefined
                      ? '0%'
                      : `${metrics.delivery_success_pct}%`
                  }
                  caption="Completed delivery attempts"
                  icon={<CheckCircle2 size={20} strokeWidth={2} />}
                />
                <MetricCard
                  label="Fallbacks used"
                  value={metrics?.fallbacks_used.toLocaleString() ?? '0'}
                  caption="Delivered via secondary channels"
                  icon={<Activity size={20} strokeWidth={2} />}
                />
              </>
            )}
          </section>

          <section className="ix-ws-charts" aria-label="Charts">
            <Card>
              <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
                Alerts by status
              </h2>
              {loading ? (
                <Skeleton height={240} />
              ) : statusData.length === 0 ? (
                <EmptyState
                  title={STRINGS.empty.alertsTitle}
                  description={STRINGS.empty.alertsBody}
                />
              ) : (
                <StatusBarChart data={statusData} />
              )}
            </Card>

            <Card>
              <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
                Alerts by urgency
              </h2>
              {loading ? (
                <Skeleton height={240} />
              ) : alerts.length === 0 ? (
                <EmptyState
                  title={STRINGS.empty.alertsTitle}
                  description={STRINGS.empty.alertsBody}
                />
              ) : (
                <UrgencyDonutChart data={urgencyData} />
              )}
            </Card>
          </section>

          <Card>
            <div className="ix-ws-toolbar" style={{ marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 20, color: 'var(--ix-navy)' }}>
                Recent alerts
              </h2>
              <Link to="/app/alerts" className="ix-btn ix-btn-outline ix-btn-sm">
                View all alerts
              </Link>
            </div>
            {loading ? (
              <Skeleton height={180} />
            ) : alerts.length === 0 ? (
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
              <Table
                rows={alerts.slice(0, 6)}
                columns={columns}
                rowKey={(row) => row.id}
                caption="Recent alerts"
              />
            )}
          </Card>
        </>
      )}
    </div>
  )
}
