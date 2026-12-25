import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
import {
  getChannels,
  getDeliveries,
  type ChannelStatus,
  type DeliveryAttempt,
} from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default function DeliveriesPage() {
  useDocumentMeta(
    'Delivery log | Intima-X',
    'Inspect delivery attempts across Push, SMS, and Email along with active channel adapter modes.',
  )

  const [rows, setRows] = useState<DeliveryAttempt[]>([])
  const [channels, setChannels] = useState<ChannelStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDeliveries = useCallback(() => {
    return Promise.all([getDeliveries(), getChannels()])
      .then(([data, channelList]) => {
        setRows(data)
        setChannels(channelList)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const loadData = useCallback(() => {
    setLoading(true)
    setError('')
    void fetchDeliveries()
  }, [fetchDeliveries])

  useEffect(() => {
    void fetchDeliveries()
  }, [fetchDeliveries])

  const simulatedSet = new Set(
    channels.filter((ch) => ch.simulated).map((ch) => ch.channel.toLowerCase()),
  )

  const columns: TableColumn<DeliveryAttempt>[] = [
    {
      key: 'alert',
      header: 'Alert',
      render: (row) => (
        <div>
          <span className="ix-truncate" title={row.alert.text} style={{ fontWeight: 600 }}>
            {row.alert.text}
          </span>
          <small style={{ color: 'var(--ix-text-soft)' }}>Alert #{row.alert.id}</small>
        </div>
      ),
    },
    {
      key: 'channel',
      header: 'Channel',
      render: (row) => {
        const label =
          STRINGS.channel[row.channel as keyof typeof STRINGS.channel] ?? row.channel
        const isSim = simulatedSet.size === 0 || simulatedSet.has(row.channel.toLowerCase())
        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 600 }}>{label}</span>
            {isSim && <Badge variant="simulated" showDot={false} />}
          </div>
        )
      },
    },
    {
      key: 'result',
      header: 'Result',
      render: (row) => <Badge variant={row.status} />,
    },
    {
      key: 'error',
      header: 'Error',
      render: (row) => (
        <span style={{ color: 'var(--ix-text-soft)' }}>{row.error || 'None'}</span>
      ),
    },
    {
      key: 'time',
      header: 'Time',
      align: 'right',
      render: (row) => (
        <span className="ix-tabular" style={{ color: 'var(--ix-text-soft)' }}>
          {dateLabel(row.attempted_at)}
        </span>
      ),
    },
  ]

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title={STRINGS.nav.deliveries}
        subtitle="Trace channel attempts, fallback steps, and whether adapters are simulated or live."
      />

      {channels.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="status">
          {channels.map((ch) => {
            const label =
              STRINGS.channel[ch.channel as keyof typeof STRINGS.channel] ?? ch.channel
            return (
              <Badge
                key={ch.channel}
                variant={ch.simulated ? 'simulated' : 'delivered'}
              >
                {label}: {ch.simulated ? 'Simulated' : ch.mode}
              </Badge>
            )
          })}
        </div>
      )}

      <Card>
        {error ? (
          <ErrorState description={error} onRetry={loadData} />
        ) : loading ? (
          <div className="ix-ws-stack" style={{ gap: 12 }}>
            <Skeleton height={48} />
            <Skeleton height={48} />
            <Skeleton height={48} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title={STRINGS.empty.deliveriesTitle}
            description={STRINGS.empty.deliveriesBody}
            action={
              <Link to="/app/send" className="ix-btn ix-btn-primary">
                {STRINGS.empty.alertsCta}
              </Link>
            }
          />
        ) : (
          <Table
            rows={rows}
            columns={columns}
            rowKey={(row, idx) => `${row.alert.id}-${row.channel}-${idx}`}
            caption="Delivery attempts"
          />
        )}
      </Card>
    </div>
  )
}
