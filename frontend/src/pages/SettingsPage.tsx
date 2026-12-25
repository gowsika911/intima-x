import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  getChannels,
  getProfile,
  sendDailyDigest,
  updatePreferences,
  type ChannelStatus,
  type UserProfile,
} from '../lib/api'

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [channels, setChannels] = useState<ChannelStatus[]>([])
  const [start, setStart] = useState('22:00')
  const [end, setEnd] = useState('07:00')
  const [digestEnabled, setDigestEnabled] = useState(true)
  const [escalationDelay, setEscalationDelay] = useState(300)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [digestBusy, setDigestBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getProfile(), getChannels()])
      .then(([data, channelList]) => {
        setProfile(data)
        setStart(data.quiet_start)
        setEnd(data.quiet_end)
        setDigestEnabled(data.digest_enabled ?? true)
        setEscalationDelay(data.escalation_delay_seconds ?? 300)
        setChannels(channelList)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true); setMessage(''); setError('')
    try {
      const updated = await updatePreferences({
        quiet_start: start,
        quiet_end: end,
        digest_enabled: digestEnabled,
        escalation_delay_seconds: Number(escalationDelay) || 300,
      })
      setProfile(updated)
      setMessage('Your notification, escalation, and digest preferences have been saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.')
    } finally { setSaving(false) }
  }

  async function triggerDigest() {
    setDigestBusy(true); setMessage(''); setError('')
    try {
      const result = await sendDailyDigest()
      setMessage(
        result.count === 0
          ? 'No low-priority alerts are currently queued for digest.'
          : `Daily digest sent via ${result.channel} for ${result.count} low-priority alert(s).`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send daily digest.')
    } finally { setDigestBusy(false) }
  }

  return <div className="page-stack narrow-page">
    <section className="page-heading"><div className="page-eyebrow"><span /> WORKSPACE PREFERENCES</div><h1>Settings</h1><p>Configure quiet hours, escalation timers, daily digest, and inspect delivery channels.</p></section>
    <section className="panel settings-panel"><div className="settings-section-heading"><span className="settings-icon">◷</span><div><h2>Quiet hours, escalation, and digest</h2><p>Non-critical alerts pause during quiet hours. Unacknowledged high/critical alerts escalate along Push, SMS, then Email.</p></div></div>
      <form onSubmit={save}>
        <div className="time-fields"><div><label className="field-label" htmlFor="quiet-start">Start time</label><input id="quiet-start" className="app-input" type="time" value={start} onChange={(event) => setStart(event.target.value)} required /></div><div className="time-arrow">→</div><div><label className="field-label" htmlFor="quiet-end">End time</label><input id="quiet-end" className="app-input" type="time" value={end} onChange={(event) => setEnd(event.target.value)} required /></div></div>
        <div className="preferences-grid">
          <div className="preference-field">
            <label className="field-label" htmlFor="escalation-delay">Escalation delay (seconds)</label>
            <input id="escalation-delay" className="app-input" type="number" min={1} max={86400} value={escalationDelay} onChange={(event) => setEscalationDelay(Number(event.target.value))} required />
          </div>
          <label className="digest-toggle" htmlFor="digest-enabled">
            <input id="digest-enabled" type="checkbox" checked={digestEnabled} onChange={(event) => setDigestEnabled(event.target.checked)} />
            <span>Batch low-priority alerts into a daily digest</span>
          </label>
        </div>
        <div className="quiet-info"><span>i</span><p>Example: 22:00 to 07:00 pauses normal and low-priority alerts overnight. Low-priority alerts queue for digest when enabled.</p></div>
        {message && <div className="form-result compact-result" role="status"><span className="result-check">✓</span>{message}</div>}
        {error && <div className="form-alert-error" role="alert">{error}</div>}
        <div className="settings-actions">
          <span>{loading ? 'Loading preferences...' : profile?.email}</span>
          <div className="settings-button-row">
            <button type="button" className="secondary-action" disabled={loading || digestBusy} onClick={() => void triggerDigest()}>
              {digestBusy ? 'Sending digest...' : 'Send digest now'}
            </button>
            <button className="primary-action" type="submit" disabled={loading || saving}>{saving ? 'Saving...' : 'Save preferences'} <span>→</span></button>
          </div>
        </div>
      </form>
    </section>
    <section className="panel account-panel">
      <div className="settings-section-heading"><span className="settings-icon account-icon">⇄</span><div><h2>Delivery channels</h2><p>Active adapter mode for each escalation tier.</p></div></div>
      <div className="channel-status-list">
        {channels.map((ch) => (
          <div className="account-detail" key={ch.channel}>
            <span>{ch.channel.toUpperCase()}</span>
            <strong className={ch.simulated ? 'channel-badge-sim' : 'channel-badge-live'}>
              {ch.simulated ? 'Simulated (default)' : `Live (${ch.mode})`}
            </strong>
          </div>
        ))}
      </div>
    </section>
    <section className="panel account-panel"><div className="settings-section-heading"><span className="settings-icon account-icon">◎</span><div><h2>Account</h2><p>Your Intima-X workspace identity.</p></div></div><div className="account-detail"><span>Email address</span><strong>{profile?.email || '—'}</strong></div><div className="account-detail"><span>Account status</span><strong className="account-active"><i /> Active</strong></div></section>
  </div>
}
