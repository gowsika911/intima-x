import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Copy, KeyRound, Plus, Trash2 } from 'lucide-react'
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
  INGEST_WEBHOOK_URL,
  createApiKey,
  createRule,
  deleteRule,
  getApiKeys,
  getChannels,
  getProfile,
  getRules,
  revokeApiKey,
  sendDailyDigest,
  updatePreferences,
  type AlertRecord,
  type ChannelStatus,
  type CreatedApiKey,
  type UserApiKey,
  type UserProfile,
  type UserRule,
} from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+05:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
]

const URGENCY_OPTIONS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
]

export default function SettingsPage() {
  useDocumentMeta(
    'Settings | Intima-X',
    'Configure quiet hours, time zone, escalation delay, daily digest, and inspect active delivery channels.',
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
  const [rules, setRules] = useState<UserRule[]>([])
  const [ruleKeyword, setRuleKeyword] = useState('')
  const [ruleUrgency, setRuleUrgency] = useState<AlertRecord['urgency']>('critical')
  const [ruleBusy, setRuleBusy] = useState(false)
  const [apiKeys, setApiKeys] = useState<UserApiKey[]>([])
  const [keyLabel, setKeyLabel] = useState('Android Notification Listener')
  const [keyBusy, setKeyBusy] = useState(false)
  const [newApiKey, setNewApiKey] = useState<CreatedApiKey | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [digestBusy, setDigestBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const fetchSettings = useCallback(() => {
    return Promise.all([getProfile(), getChannels(), getRules(), getApiKeys()])
      .then(([data, channelList, ruleList, keyList]) => {
        setProfile(data)
        setStart(data.quiet_start)
        setEnd(data.quiet_end)
        setDigestEnabled(data.digest_enabled ?? true)
        setEscalationDelay(data.escalation_delay_seconds ?? 300)
        setPhoneNumber(data.phone_number ?? '')
        setFcmToken(data.fcm_token ?? '')
        setChannels(channelList)
        setRules(ruleList)
        setApiKeys(keyList)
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

  async function handleAddRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ruleKeyword.trim()) return
    setRuleBusy(true)
    setError('')
    setToast('')
    try {
      const created = await createRule(ruleKeyword.trim(), ruleUrgency)
      setRules((prev) => [created, ...prev])
      setRuleKeyword('')
      setToast('Custom rule added')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create rule.')
    } finally {
      setRuleBusy(false)
    }
  }

  async function handleDeleteRule(ruleId: number) {
    setError('')
    try {
      await deleteRule(ruleId)
      setRules((prev) => prev.filter((item) => item.id !== ruleId))
      setToast('Custom rule removed')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove rule.')
    }
  }

  async function handleCreateKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!keyLabel.trim()) return
    setKeyBusy(true)
    setError('')
    setToast('')
    try {
      const created = await createApiKey(keyLabel.trim())
      setNewApiKey(created)
      setApiKeys((prev) => [created, ...prev])
      setToast('API key generated')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate API key.')
    } finally {
      setKeyBusy(false)
    }
  }

  async function handleRevokeKey(keyId: number) {
    setError('')
    try {
      await revokeApiKey(keyId)
      setApiKeys((prev) => prev.filter((item) => item.id !== keyId))
      if (newApiKey?.id === keyId) setNewApiKey(null)
      setToast('API key revoked')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revoke API key.')
    }
  }

  function handleCopy(value: string, label: string) {
    void navigator.clipboard?.writeText(value)
    setToast(`${label} copied`)
  }

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title={STRINGS.nav.settings}
        subtitle="Manage quiet hours, time zone, escalation timing, daily digest, and channel adapters."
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
                    hint="Used by the SMS escalation adapter when Twilio is configured."
                  />
                  <Input
                    label="FCM device token"
                    placeholder="Optional Firebase Cloud Messaging token"
                    value={fcmToken}
                    onChange={(event) => setFcmToken(event.target.value)}
                    hint="Target mobile device token for FCM push delivery."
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

      {!loading && profile && (
        <div className="ix-ws-split">
          <Card>
            <h2 style={{ margin: '0 0 8px', fontSize: 20, color: 'var(--ix-navy)' }}>
              Custom keyword rules
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--ix-text-soft)' }}>
              Match incoming alert text against your own keywords before ML or Ollama classification.
            </p>
            <form className="ix-ws-form" onSubmit={handleAddRule}>
              <div className="ix-ws-two-col">
                <Input
                  label="Keyword or phrase"
                  placeholder="e.g. hostel gate, exam hall"
                  value={ruleKeyword}
                  onChange={(event) => setRuleKeyword(event.target.value)}
                  required
                />
                <Select
                  label="Assign urgency"
                  value={ruleUrgency}
                  onChange={(event) => setRuleUrgency(event.target.value as AlertRecord['urgency'])}
                  options={URGENCY_OPTIONS}
                />
              </div>
              <div className="ix-ws-toolbar">
                <Button type="submit" loading={ruleBusy}>
                  <Plus size={16} strokeWidth={2} />
                  Add rule
                </Button>
              </div>
            </form>

            <div className="ix-ws-stack" style={{ gap: 8, marginTop: 16 }}>
              {rules.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, color: 'var(--ix-text-soft)' }}>
                  No custom rules configured yet.
                </p>
              ) : (
                rules.map((rule) => (
                  <div className="ix-sim-item" key={rule.id}>
                    <div className="ix-sim-item-copy">
                      <strong>{rule.keyword}</strong>
                      <small>Overrides classifier with {rule.urgency} urgency</small>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Badge variant={rule.urgency}>{rule.urgency}</Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete rule ${rule.keyword}`}
                        onClick={() => void handleDeleteRule(rule.id)}
                      >
                        <Trash2 size={16} strokeWidth={2} />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <h2 style={{ margin: '0 0 8px', fontSize: 20, color: 'var(--ix-navy)' }}>
              Webhook and API keys
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--ix-text-soft)' }}>
              Connect an Android Notification Listener service or external website using your scoped webhook key.
            </p>
            <div className="ix-sim-item" style={{ marginBottom: 16 }}>
              <div className="ix-sim-item-copy">
                <strong>Ingestion webhook URL</strong>
                <small style={{ wordBreak: 'break-all' }}>{INGEST_WEBHOOK_URL}</small>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopy(INGEST_WEBHOOK_URL, 'Webhook URL')}
              >
                <Copy size={16} strokeWidth={2} />
                Copy
              </Button>
            </div>

            <form className="ix-ws-form" onSubmit={handleCreateKey}>
              <Input
                label="Integration label"
                placeholder="e.g. Android Notification Listener"
                value={keyLabel}
                onChange={(event) => setKeyLabel(event.target.value)}
                required
              />
              <div className="ix-ws-toolbar">
                <Button type="submit" loading={keyBusy}>
                  <KeyRound size={16} strokeWidth={2} />
                  Generate API key
                </Button>
              </div>
            </form>

            {newApiKey && (
              <div
                className="ix-sim-item"
                style={{
                  marginTop: 16,
                  border: '1px solid var(--ix-blue)',
                  background: 'rgba(10, 108, 220, 0.06)',
                }}
              >
                <div className="ix-sim-item-copy">
                  <strong>New key (shown once): {newApiKey.label}</strong>
                  <small style={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                    {newApiKey.api_key}
                  </small>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(newApiKey.api_key, 'API key')}
                >
                  <Copy size={16} strokeWidth={2} />
                  Copy key
                </Button>
              </div>
            )}

            <div className="ix-ws-stack" style={{ gap: 8, marginTop: 16 }}>
              {apiKeys.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, color: 'var(--ix-text-soft)' }}>
                  No active API keys yet.
                </p>
              ) : (
                apiKeys.map((item) => (
                  <div className="ix-sim-item" key={item.id}>
                    <div className="ix-sim-item-copy">
                      <strong>{item.label}</strong>
                      <small>Prefix {item.key_prefix}...</small>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Revoke API key ${item.label}`}
                      onClick={() => void handleRevokeKey(item.id)}
                    >
                      <Trash2 size={16} strokeWidth={2} />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
