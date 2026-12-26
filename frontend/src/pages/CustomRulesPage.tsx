import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Toast,
} from '../components/ui'
import {
  createRule,
  deleteRule,
  getRules,
  type AlertRecord,
  type UserRule,
} from '../lib/api'
import { useDocumentMeta } from '../lib/useDocumentMeta'

const URGENCY_OPTIONS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
]

export default function CustomRulesPage() {
  useDocumentMeta(
    'Custom Rules | Intima-X',
    'Define personal keyword rules evaluated before ML and Ollama classification.',
  )

  const [rules, setRules] = useState<UserRule[]>([])
  const [keyword, setKeyword] = useState('')
  const [urgency, setUrgency] = useState<AlertRecord['urgency']>('critical')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')

  const fetchRules = useCallback(() => {
    return getRules()
      .then(setRules)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const reload = useCallback(() => {
    setLoading(true)
    setError('')
    void fetchRules()
  }, [fetchRules])

  useEffect(() => {
    void fetchRules()
  }, [fetchRules])

  async function handleAddRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!keyword.trim()) return
    setBusy(true)
    setError('')
    setToast('')
    try {
      const created = await createRule(keyword.trim(), urgency)
      setRules((prev) => [created, ...prev])
      setKeyword('')
      setToast('Custom rule added')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create rule.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteRule(ruleId: number) {
    setError('')
    setToast('')
    try {
      await deleteRule(ruleId)
      setRules((prev) => prev.filter((item) => item.id !== ruleId))
      setToast('Custom rule removed')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove rule.')
    }
  }

  return (
    <div className="ix-ws-stack">
      <PageHeader
        title="Custom rules"
        subtitle="Keyword rules evaluated before predefined rules, ML, and Ollama classification."
      />

      {toast && <Toast kind="success" message={toast} onDismiss={() => setToast('')} />}

      {error && rules.length === 0 && !loading ? (
        <Card>
          <ErrorState description={error} onRetry={reload} />
        </Card>
      ) : (
        <div className="ix-ws-split">
          <Card>
            <h2 style={{ margin: '0 0 8px', fontSize: 20, color: 'var(--ix-navy)' }}>
              Add keyword rule
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--ix-text-soft)' }}>
              Incoming alerts containing this phrase (case-insensitive) immediately receive the selected urgency.
            </p>
            <form className="ix-ws-form" onSubmit={handleAddRule}>
              <Input
                label="Keyword or phrase"
                placeholder="e.g. hostel gate, lab server, exam hall"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                required
              />
              <Select
                label="Assign urgency"
                value={urgency}
                onChange={(event) => setUrgency(event.target.value as AlertRecord['urgency'])}
                options={URGENCY_OPTIONS}
              />
              {error && <Toast kind="error" message={error} onDismiss={() => setError('')} />}
              <div className="ix-ws-toolbar">
                <Button type="submit" loading={busy}>
                  <Plus size={16} strokeWidth={2} />
                  Add rule
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <h2 style={{ margin: '0 0 16px', fontSize: 20, color: 'var(--ix-navy)' }}>
              Active rules
            </h2>
            {loading ? (
              <div className="ix-ws-stack" style={{ gap: 12 }}>
                <Skeleton height={48} />
                <Skeleton height={48} />
              </div>
            ) : rules.length === 0 ? (
              <EmptyState
                title="No custom rules yet"
                description="Add a keyword rule on the left to override urgency for specific messages."
              />
            ) : (
              <div className="ix-ws-stack" style={{ gap: 10 }}>
                {rules.map((rule) => (
                  <div className="ix-sim-item" key={rule.id}>
                    <div className="ix-sim-item-copy">
                      <strong>{rule.keyword}</strong>
                      <small>Matches case-insensitively before ML and Ollama</small>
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
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
