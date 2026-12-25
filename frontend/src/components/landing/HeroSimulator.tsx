import { useEffect, useState } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Badge, BellMotif, Button, Card } from '../ui'

type SimStage = 0 | 1 | 2 | 3

const CRITICAL_RULES = [
  'server down',
  'outage',
  'security breach',
  'data loss',
  'emergency',
  'fire',
  'critical',
  'urgent',
  'avasaram',
  'அவசரம்',
]
const HIGH_RULES = [
  'exam',
  'hall ticket',
  'deadline',
  'due today',
  'last date',
  'payment due',
  'fee',
  'assignment',
  'bus route changed',
]
const LOW_RULES = [
  'newsletter',
  'offer',
  'sale',
  'discount',
  'promotion',
  'webinar',
  'unsubscribe',
]

function classifyPreview(text: string): { urgency: 'critical' | 'high' | 'normal' | 'low'; rule: string } {
  const lower = text.toLowerCase()
  for (const r of CRITICAL_RULES) {
    if (lower.includes(r)) return { urgency: 'critical', rule: `rule: "${r}"` }
  }
  for (const r of HIGH_RULES) {
    if (lower.includes(r)) return { urgency: 'high', rule: `rule: "${r}"` }
  }
  for (const r of LOW_RULES) {
    if (lower.includes(r)) return { urgency: 'low', rule: `rule: "${r}"` }
  }
  return { urgency: 'normal', rule: 'no keyword match (routed to ML/fallback)' }
}

const STAGE_LABELS = [
  'Stage 1 of 4: Incoming stream classified by urgency',
  'Stage 2 of 4: Duplicate collapsed into original alert',
  'Stage 3 of 4: Normal alert parked until 07:00 quiet hours end',
  'Stage 4 of 4: Critical bell rings and Push falls back to SMS then Email',
]

export function HeroSimulator() {
  const reducedMotion = useReducedMotion()
  const [stage, setStage] = useState<SimStage>(0)
  const [paused, setPaused] = useState(false)
  const [customText, setCustomText] = useState('Avasaram: lab server down')

  useEffect(() => {
    if (reducedMotion || paused) return
    const timer = window.setInterval(() => {
      setStage((prev) => ((prev + 1) % 4) as SimStage)
    }, 2500)
    return () => window.clearInterval(timer)
  }, [paused, reducedMotion])

  const preview = classifyPreview(customText.trim() || 'Library opens at 9 AM')
  const isCriticalRinging = stage === 3 || reducedMotion

  return (
    <Card
      strong
      className="ix-sim-card"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Interactive preview of alert triage and routing"
    >
      <div className="ix-sim-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <BellMotif size="md" ringing={Boolean(isCriticalRinging)} />
          <div>
            <span className="ix-kicker">Interactive preview</span>
            <div style={{ color: 'var(--ix-navy)', fontWeight: 700, fontSize: 16 }}>
              Live triage stream
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label={paused ? 'Resume simulation' : 'Pause simulation'}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? <Play size={16} strokeWidth={2} /> : <Pause size={16} strokeWidth={2} />}
          {paused ? 'Resume' : 'Pause'}
        </Button>
      </div>

      <div style={{ color: 'var(--ix-text-soft)', fontSize: 12, fontWeight: 600 }}>
        {STAGE_LABELS[stage]}
      </div>

      <div className="ix-sim-lanes">
        <div className="ix-sim-item">
          <div className="ix-sim-item-copy">
            <strong>Production database unreachable</strong>
            <small>monitoring · Push failed, escalated to SMS</small>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <Badge variant="critical" />
            <Badge variant="delivered" />
          </div>
        </div>

        <AnimatePresence mode="popLayout">
          {stage < 1 ? (
            <motion.div
              key="dup-incoming"
              className="ix-sim-item"
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22 }}
            >
              <div className="ix-sim-item-copy">
                <strong>DB node unreachable (retry #2)</strong>
                <small>monitoring · semantic match 0.91</small>
              </div>
              <Badge variant="high" />
            </motion.div>
          ) : (
            <motion.div
              key="dup-collapsed"
              className="ix-sim-item"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.22 }}
            >
              <div className="ix-sim-item-copy">
                <strong>DB node unreachable (retry #2)</strong>
                <small>Collapsed into original alert</small>
              </div>
              <Badge variant="suppressed" />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="ix-sim-item">
          <div className="ix-sim-item-copy">
            <strong>Weekly digest and schedule update</strong>
            <small>portal · {stage >= 2 ? 'Held until 07:00' : 'Queued during quiet hours'}</small>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <Badge variant="normal" />
            <Badge variant="held" />
          </div>
        </div>
      </div>

      <div className="ix-sim-chain" aria-label="Channel fallback chain">
        <span>Fallback chain:</span>
        <Badge variant={stage === 3 ? 'failed' : 'neutral'} showDot={false}>
          Push {stage === 3 ? 'failed' : 'primary'}
        </Badge>
        <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
        <Badge variant={stage === 3 ? 'delivered' : 'neutral'} showDot={false}>
          SMS {stage === 3 ? 'delivered' : 'standby'}
        </Badge>
        <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
        <Badge variant="neutral" showDot={false}>
          Email
        </Badge>
      </div>

      <div className="ix-sim-try">
        <label htmlFor="hero-sim-input" className="ix-label" style={{ fontSize: 12 }}>
          Test a keyword rule (English, Tamil, or Tanglish)
        </label>
        <div className="ix-sim-try-row">
          <input
            id="hero-sim-input"
            className="ix-input"
            style={{ height: 44, fontSize: 14 }}
            value={customText}
            onChange={(event) => setCustomText(event.target.value)}
            placeholder="Type an alert message"
          />
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <Badge variant={preview.urgency} />
          </div>
        </div>
        <span className="ix-field-hint">{preview.rule}</span>
      </div>
    </Card>
  )
}
