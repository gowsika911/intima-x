import { useEffect, useState } from 'react'\nimport type { FormEvent } from 'react'
import { getProfile, updateQuietHours, type UserProfile } from '../lib/api'

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [start, setStart] = useState('22:00')
  const [end, setEnd] = useState('07:00')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getProfile().then((data) => {
      setProfile(data)
      setStart(data.quiet_start)
      setEnd(data.quiet_end)
    }).catch((err: Error) => setError(err.message)).finally(() => setLoading(false))
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true); setMessage(''); setError('')
    try {
      const updated = await updateQuietHours({ quiet_start: start, quiet_end: end })
      setProfile(updated)
      setMessage('Your quiet hours have been saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.')
    } finally { setSaving(false) }
  }

  return <div className="page-stack narrow-page">
    <section className="page-heading"><div className="page-eyebrow"><span /> WORKSPACE PREFERENCES</div><h1>Settings</h1><p>Choose when non-critical notifications should pause.</p></section>
    <section className="panel settings-panel"><div className="settings-section-heading"><span className="settings-icon">◷</span><div><h2>Quiet hours</h2><p>Non-critical alerts are held during this window. Critical alerts are always delivered immediately.</p></div></div>
      <form onSubmit={save}><div className="time-fields"><div><label className="field-label" htmlFor="quiet-start">Start time</label><input id="quiet-start" className="app-input" type="time" value={start} onChange={(event) => setStart(event.target.value)} required /></div><div className="time-arrow">→</div><div><label className="field-label" htmlFor="quiet-end">End time</label><input id="quiet-end" className="app-input" type="time" value={end} onChange={(event) => setEnd(event.target.value)} required /></div></div>
        <div className="quiet-info"><span>i</span><p>Example: 22:00 to 07:00 pauses normal and low-priority alerts overnight.</p></div>
        {message && <div className="form-result compact-result" role="status"><span className="result-check">✓</span>{message}</div>}
        {error && <div className="form-alert-error" role="alert">{error}</div>}
        <div className="settings-actions"><span>{loading ? 'Loading preferences...' : profile?.email}</span><button className="primary-action" type="submit" disabled={loading || saving}>{saving ? 'Saving...' : 'Save preferences'} <span>→</span></button></div>
      </form>
    </section>
    <section className="panel account-panel"><div className="settings-section-heading"><span className="settings-icon account-icon">◎</span><div><h2>Account</h2><p>Your Intima-X workspace identity.</p></div></div><div className="account-detail"><span>Email address</span><strong>{profile?.email || '—'}</strong></div><div className="account-detail"><span>Account status</span><strong className="account-active"><i /> Active</strong></div></section>
  </div>
}
