import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Copy, KeyRound, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Skeleton,
  Toast,
} from '../components/ui'
import {
  INGEST_WEBHOOK_URL,
  createApiKey,
  getApiKeys,
  revokeApiKey,
  type CreatedApiKey,
  type UserApiKey,
} from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

export default function WebhooksPage() {
  useDocumentMeta(
    'Webhooks | Intima-X',
    'Optional ingestion webhook URL and scoped API keys for Android Notification Listener or external sites.',
  )

  const [apiKeys, setApiKeys] = useState<UserApiKey[]>([])
  const [keyLabel, setKeyLabel] = useState('Android Notification Listener')
  const [newApiKey, setNewApiKey] = useState<CreatedApiKey | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const fetchKeys = useCallback(() => {
    return getApiKeys()
      .then(setApiKeys)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const reload = useCallback(() => {
    setLoading(true)
    setError('')
    void fetchKeys()
  }, [fetchKeys])

  useEffect(() => {
    void fetchKeys()
  }, [fetchKeys])

  async function handleCreateKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!keyLabel.trim()) return
    setBusy(true)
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
      setBusy(false)
    }
  }

  async function handleRevokeKey(keyId: number) {
    setError('')
    setToast('')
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

  const curlSnippet = `curl -X POST "${INGEST_WEBHOOK_URL}" \\\n  -H "Content-Type: application/json" \\\n  -H "X-API-Key: ${newApiKey?.api_key ?? 'ix_your_generated_key'}" \\\n  -d '{"source":"android:com.whatsapp","text":"Avasaram: lab server down"}'`

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title="Webhooks"
        subtitle="Optional ingestion endpoint and scoped API keys for Android Notification Listener or external websites."
      />

      {toast && <Toast kind="success" message={toast} onDismiss={() => setToast('')} />}

      {error && apiKeys.length === 0 && !loading ? (
        <Card>
          <ErrorState description={error} onRetry={reload} />
        </Card>
      ) : (
        <div className="ix-ws-split">
          <Card>
            <h2 style={{ margin: '0 0 8px', fontSize: 20, color: 'var(--ix-navy)' }}>
              Ingestion endpoint and key generator
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--ix-text-soft)' }}>
              Skip this page if you only send alerts from the workspace. Otherwise generate a scoped key and paste it into your Android listener or webhook caller.
            </p>

            <div className="ix-sim-item" style={{ marginBottom: 16 }}>
              <div className="ix-sim-item-copy">
                <strong>POST webhook URL</strong>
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
              {error && <Toast kind="error" message={error} onDismiss={() => setError('')} />}
              <div className="ix-ws-toolbar">
                <Button type="submit" loading={busy}>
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
          </Card>

          <div className="ix-ws-stack">
            <Card>
              <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
                Active API keys
              </h2>
              {loading ? (
                <div className="ix-ws-stack" style={{ gap: 12 }}>
                  <Skeleton height={48} />
                  <Skeleton height={48} />
                </div>
              ) : apiKeys.length === 0 ? (
                <EmptyState
                  title="No active API keys"
                  description="Generate an API key only if you want an external app or Android phone to push alerts here."
                />
              ) : (
                <div className="ix-ws-stack" style={{ gap: 10 }}>
                  {apiKeys.map((item) => (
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
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: 18, color: 'var(--ix-navy)' }}>
                  Example webhook request
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopy(curlSnippet, 'cURL snippet')}
                >
                  <Copy size={14} strokeWidth={2} />
                  Copy
                </Button>
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: 14,
                  borderRadius: 12,
                  background: '#0A1F5C',
                  color: '#E9F3FF',
                  fontSize: 12,
                  lineHeight: 1.5,
                  overflowX: 'auto',
                }}
              >
                {curlSnippet}
              </pre>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
