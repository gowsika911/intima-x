import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Switch,
  Toast,
} from '../components/ui'
import { STRINGS } from '../content/strings'
import {
  getChannels,
  getProfile,
  sendDailyDigest,
  updatePreferences,
  type ChannelStatus,
  type UserProfile,
} from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+05:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
]

export default function SettingsPage() {
  useDocumentMeta(
    'Settings | Intima-X',
    'Configure quiet hours, time zone, escalation delay, daily digest, and delivery targets.',
  )

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [channels, setChannels] = useState<ChannelStatus[]>([])
  const [start, setStart] = useState('22:00')
  const [end, setEnd] = useState('07:00')
  const [timezone, setTimezone] = useState(
    () => localStorage.getItem('intima_x_timezone') || 'Asia/Kolkata',
  )
  const [digestEnabled, setDigestEnabled] = useState(true)
  const [escalationDelay, setEscalationDelay] = useState(300)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [fcmToken, setFcmToken] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [digestBusy, setDigestBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const fetchSettings = useCallback(() => {
    return Promise.all([getProfile(), getChannels()])
      .then(([data, channelList]) => {
        setProfile(data)
        setStart(data.quiet_start)
        setEnd(data.quiet_end)
        setDigestEnabled(data.digest_enabled ?? true)
        setEscalationDelay(data.escalation_delay_seconds ?? 300)
        setPhoneNumber(data.phone_number ?? '')
        setFcmToken(data.fcm_token ?? '')
        setChannels(channelList)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const loadSettings = useCallback(() => {
    setLoading(true)
    setError('')
    void fetchSettings()
  }, [fetchSettings])

  useEffect(() => {
    void fetchSettings()
  }, [fetchSettings])

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setToast('')
    setError('')
    try {
      localStorage.setItem('intima_x_timezone', timezone)
      const updated = await updatePreferences({
        quiet_start: start,
        quiet_end: end,
        digest_enabled: digestEnabled,
        escalation_delay_seconds: Number(escalationDelay) || 300,
        phone_number: phoneNumber.trim() || null,
        fcm_token: fcmToken.trim() || null,
      })
      setProfile(updated)
      setToast(STRINGS.toasts.quietHoursSaved)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preferences.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDigest() {
    setDigestBusy(true)
    setToast('')
    setError('')
    try {
      const result = await sendDailyDigest()
      setToast(
        result.count === 0
          ? 'No alerts queued for digest'
          : STRINGS.toasts.digestSent,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send daily digest.')
    } finally {
      setDigestBusy(false)
    }
  }

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title={STRINGS.nav.settings}
        subtitle="Manage quiet hours, time zone, escalation timing, daily digest, and delivery targets."
      />

      {toast && <Toast kind="success" message={toast} onDismiss={() => setToast('')} />}

      {error && !profile ? (
        <Card>
          <ErrorState description={error} onRetry={loadSettings} />
        </Card>
      ) : (
        <div className="ix-ws-split">
          <Card>
            <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
              Quiet hours and routing preferences
            </h2>
            {loading ? (
              <div className="ix-ws-stack" style={{ gap: 16 }}>
                <Skeleton height={48} />
                <Skeleton height={48} />
                <Skeleton height={48} />
              </div>
            ) : (
              <form className="ix-ws-form" onSubmit={handleSave}>
                <div className="ix-ws-two-col">
                  <Input
                    label="Quiet hours start"
                    type="time"
                    value={start}
                    onChange={(event) => setStart(event.target.value)}
                    required
                  />
                  <Input
                    label="Quiet hours end"
                    type="time"
                    value={end}
                    onChange={(event) => setEnd(event.target.value)}
                    required
                  />
                </div>

                <Select
                  label="Time zone"
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  options={TIMEZONES}
                />

                <Input
                  label="Escalation delay (seconds)"
                  type="number"
                  min={1}
                  max={86400}
                  value={String(escalationDelay)}
                  onChange={(event) => setEscalationDelay(Number(event.target.value))}
                  hint="Delay before escalating unacknowledged critical or high alerts along Push, SMS, then Email."
                  required
                />

                <Switch
                  label="Daily digest for low-priority alerts"
                  description="Hold low-priority alerts and deliver them in one summary."
                  checked={digestEnabled}
                  onChange={setDigestEnabled}
                />

                <div className="ix-ws-two-col">
                  <Input
                    label="Phone number (SMS)"
                    type="tel"
                    placeholder="+919876543210"
                    value={phoneNumber}
                    onChange={(event) => setPhoneNumber(event.target.value)}
                    hint="Used by Twilio SMS when configured."
                  />
                  <Input
                    label="FCM device token"
                    placeholder="Optional Firebase Cloud Messaging token"
                    value={fcmToken}
                    onChange={(event) => setFcmToken(event.target.value)}
                    hint="Target mobile token for FCM push delivery."
                  />
                </div>

                {error && <Toast kind="error" message={error} onDismiss={() => setError('')} />}

                <div className="ix-ws-toolbar">
                  <Button
                    variant="outline"
                    loading={digestBusy}
                    onClick={() => void handleDigest()}
                  >
                    Send digest now
                  </Button>
                  <Button type="submit" loading={saving}>
                    Save preferences
                  </Button>
                </div>
              </form>
            )}
          </Card>

          <div className="ix-ws-stack">
            <Card>
              <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
                Channel adapters
              </h2>
              <div className="ix-ws-stack" style={{ gap: 12 }}>
                {channels.map((ch) => {
                  const label =
                    STRINGS.channel[ch.channel as keyof typeof STRINGS.channel] ?? ch.channel
                  return (
                    <div className="ix-sim-item" key={ch.channel}>
                      <div className="ix-sim-item-copy">
                        <strong>{label}</strong>
                        <small>{ch.simulated ? 'Local simulated adapter' : `Live (${ch.mode})`}</small>
                      </div>
                      <Badge variant={ch.simulated ? 'simulated' : 'delivered'}>
                        {ch.simulated ? 'Simulated' : ch.mode}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            </Card>

            <Card>
              <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
                Account
              </h2>
              <div className="ix-ws-stack" style={{ gap: 12 }}>
                <div className="ix-sim-item">
                  <span style={{ color: 'var(--ix-text-soft)', fontSize: 14 }}>Signed in as</span>
                  <strong>{profile?.email || 'Loading'}</strong>
                </div>
                <div className="ix-sim-item">
                  <span style={{ color: 'var(--ix-text-soft)', fontSize: 14 }}>Status</span>
                  <Badge variant="delivered">Active</Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
