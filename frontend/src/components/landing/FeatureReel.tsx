import { useEffect, useState } from 'react'
import { CheckCircle2, Pause, Play } from 'lucide-react'
import { REEL_SCENES } from '../../content/landingData'
import { Badge } from '../ui'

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

function testKeywordRule(text: string): { urgency: 'critical' | 'high' | 'normal' | 'low'; note: string } {
  const lower = text.toLowerCase()
  for (const r of CRITICAL_RULES) {
    if (lower.includes(r)) return { urgency: 'critical', note: `Rule matched: "${r}"` }
  }
  for (const r of HIGH_RULES) {
    if (lower.includes(r)) return { urgency: 'high', note: `Rule matched: "${r}"` }
  }
  for (const r of LOW_RULES) {
    if (lower.includes(r)) return { urgency: 'low', note: `Rule matched: "${r}"` }
  }
  return { urgency: 'normal', note: 'No keyword rule matched (routed to ML / fallback)' }
}

export function FeatureReel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hovered, setHovered] = useState(false)
  const [probeText, setProbeText] = useState('Avasaram: lab server down')

  useEffect(() => {
    if (!playing || hovered) return
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % REEL_SCENES.length)
    }, 3600)
    return () => window.clearInterval(timer)
  }, [playing, hovered])

  const scene = REEL_SCENES[activeIndex]
  const probe = testKeywordRule(probeText.trim() || 'Library opens at 9 AM')

  return (
    <div
      className="reel-shell"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="reel-topbar">
        <div className="reel-tabs" role="tablist" aria-label="Product workflow scenes">
          {REEL_SCENES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              className={`reel-tab ${activeIndex === idx ? 'active' : ''}`}
              onClick={() => setActiveIndex(idx)}
            >
              <span>0{idx + 1}</span>
              {item.id === 'triage'
                ? 'Urgency Triage'
                : item.id === 'dedupe'
                  ? 'Deduplication'
                  : item.id === 'quiet'
                    ? 'Quiet Hours'
                    : 'Fallback Router'}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="reel-play-btn"
          aria-label={playing ? 'Pause reel' : 'Play reel'}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? <Pause size={16} strokeWidth={2} /> : <Play size={16} strokeWidth={2} />}
          <span>{playing ? (hovered ? 'Paused on hover' : 'Pause') : 'Play'}</span>
        </button>
      </div>

      <div className="reel-stage" key={scene.id}>
        <div className="reel-copy">
          <span className="reel-kicker">{scene.kicker}</span>
          <h3>{scene.title}</h3>
          <p>{scene.description}</p>

          <div className="reel-probe">
            <label htmlFor="reel-probe-input">Try keyword triage (EN / Tamil / Tanglish)</label>
            <div className="reel-probe-row">
              <input
                id="reel-probe-input"
                value={probeText}
                onChange={(event) => setProbeText(event.target.value)}
                placeholder="Type an alert message"
              />
              <Badge variant={probe.urgency} />
            </div>
            <small>{probe.note}</small>
          </div>
        </div>

        <div className="reel-preview-card">
          <div className="reel-sample-header">
            <div>
              <strong>{scene.sampleText}</strong>
              <small>{scene.sampleMeta}</small>
            </div>
            <Badge variant={scene.badge}>{scene.badgeLabel}</Badge>
          </div>

          <div className="reel-steps">
            {scene.steps.map((step) => (
              <div className={`reel-step-row ${step.status}`} key={step.label}>
                <CheckCircle2
                  size={18}
                  strokeWidth={2}
                  color={step.status === 'active' ? 'var(--accent)' : 'var(--brand-primary)'}
                  aria-hidden="true"
                />
                <div>
                  <strong>{step.label}</strong>
                  <small>{step.detail}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
