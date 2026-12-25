import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BellRing, Clock, GitMerge, Languages, ShieldCheck } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { Badge, Card } from '../ui'

gsap.registerPlugin(ScrollTrigger)

const STORY_STEPS = [
  {
    step: '01',
    title: 'Ingest from any source',
    detail: 'Alerts arrive via JWT session or API key endpoint with strict schema validation and rate limits.',
    badge: 'received' as const,
    sample: 'POST /ingest -> schema validated',
  },
  {
    step: '02',
    title: 'Classify urgency',
    detail: 'Rule-first checks catch critical outages in English, Tamil, and Tanglish before ML or Ollama runs.',
    badge: 'critical' as const,
    sample: 'Critical rule matched: "server down"',
  },
  {
    step: '03',
    title: 'Collapse duplicates',
    detail: 'Exact SHA-256 fingerprints and multilingual pgvector embeddings suppress repeat alerts within 30 minutes.',
    badge: 'suppressed' as const,
    sample: 'Semantic similarity 0.91 -> suppressed',
  },
  {
    step: '04',
    title: 'Respect quiet hours',
    detail: 'Non-critical alerts wait until quiet hours end. Critical alerts always deliver immediately.',
    badge: 'held' as const,
    sample: 'Held at 23:30 -> scheduled 07:00',
  },
  {
    step: '05',
    title: 'Route and escalate',
    detail: 'Delivery walks Push, SMS, and Email. Unacknowledged critical or high alerts escalate on timer.',
    badge: 'delivered' as const,
    sample: 'Push -> SMS -> Email fallback active',
  },
  {
    step: '06',
    title: 'Learn from feedback',
    detail: 'Operators correct urgency in the workspace; corrections are indexed in pgvector for future RAG context.',
    badge: 'acknowledged' as const,
    sample: 'Feedback stored with 384-d vector',
  },
]

function CountUpNumber({ target, suffix = '', decimals = 0 }: { target: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reducedMotion = useReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!inView || reducedMotion) return
    let frame = 0
    const start = performance.now()
    const duration = 700
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(target * eased)
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [inView, target, reducedMotion])

  const displayed = reducedMotion ? target : value

  return (
    <span ref={ref} className="ix-tabular">
      {displayed.toFixed(decimals)}
      {suffix}
    </span>
  )
}

export function LandingSections() {
  const reducedMotion = useReducedMotion()
  const storyRef = useRef<HTMLDivElement | null>(null)
  const progressRef = useRef<HTMLDivElement | null>(null)
  const [activeStep, setActiveStep] = useState(0)

  useEffect(() => {
    if (reducedMotion || !storyRef.current || !progressRef.current) return
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()
      mm.add('(min-width: 901px)', () => {
        ScrollTrigger.create({
          trigger: storyRef.current,
          start: 'top 110px',
          end: '+=680',
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => {
            if (progressRef.current) {
              progressRef.current.style.transform = `scaleY(${Math.max(0.08, self.progress)})`
            }
            const idx = Math.min(
              STORY_STEPS.length - 1,
              Math.floor(self.progress * STORY_STEPS.length),
            )
            setActiveStep(idx)
          },
        })
      })
    }, storyRef)
    return () => ctx.revert()
  }, [reducedMotion])

  const currentStory = STORY_STEPS[activeStep]

  return (
    <>
      {/* 3. Pinned 6-step Story */}
      <section className="ix-section" id="how-it-works" ref={storyRef}>
        <div className="ix-container">
          <div className="ix-section-head">
            <span className="ix-kicker">How it works</span>
            <h2>Six stages from raw event to calm delivery</h2>
            <p>
              Scroll through the pipeline or select any stage to inspect how Intima-X
              decides what reaches your device.
            </p>
          </div>

          <div className="ix-story-grid">
            <div className="ix-story-steps">
              <div className="ix-story-rail" aria-hidden="true">
                <div
                  ref={progressRef}
                  className="ix-story-progress"
                  style={{
                    transform: `scaleY(${(activeStep + 1) / STORY_STEPS.length})`,
                  }}
                />
              </div>
              {STORY_STEPS.map((item, index) => (
                <button
                  key={item.step}
                  type="button"
                  className={`ix-story-step ${activeStep === index ? 'active' : ''}`}
                  onClick={() => setActiveStep(index)}
                  aria-current={activeStep === index ? 'step' : undefined}
                >
                  <strong>
                    {item.step} · {item.title}
                  </strong>
                  <p>{item.detail}</p>
                </button>
              ))}
            </div>

            <Card strong style={{ position: 'sticky', top: 112 }}>
              <span className="ix-kicker">Stage {currentStory.step}</span>
              <h3
                style={{
                  margin: '8px 0 16px',
                  color: 'var(--ix-navy)',
                  fontSize: 24,
                }}
              >
                {currentStory.title}
              </h3>
              <p
                style={{
                  margin: '0 0 24px',
                  color: 'var(--ix-text-soft)',
                  fontSize: 16,
                  lineHeight: 1.5,
                }}
              >
                {currentStory.detail}
              </p>
              <div className="ix-sim-item">
                <div className="ix-sim-item-copy">
                  <strong>{currentStory.sample}</strong>
                  <small>Pipeline trace</small>
                </div>
                <Badge variant={currentStory.badge} />
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* 4. Asymmetric Bento Grid */}
      <section className="ix-section" id="features">
        <div className="ix-container">
          <div className="ix-section-head">
            <span className="ix-kicker">Core capabilities</span>
            <h2>Built for high-signal notification routing</h2>
            <p>
              Each layer works independently so a model timeout or channel outage never
              drops a critical alert.
            </p>
          </div>

          <div className="ix-bento-grid">
            <Card className="ix-bento-wide ix-bento-tile">
              <div>
                <GitMerge size={20} strokeWidth={2} color="var(--ix-blue)" aria-hidden="true" />
                <h3>Exact and semantic deduplication</h3>
                <p>
                  SHA-256 fingerprints catch exact repeats immediately, while 384-dimension
                  pgvector embeddings merge paraphrased incidents within a 30-minute window.
                </p>
              </div>
              <div className="ix-sim-item">
                <div className="ix-sim-item-copy">
                  <strong>Primary database node unreachable</strong>
                  <small>2 duplicates collapsed into Alert #104</small>
                </div>
                <Badge variant="suppressed" />
              </div>
            </Card>

            <Card className="ix-bento-side ix-bento-tile">
              <div>
                <Clock size={20} strokeWidth={2} color="var(--ix-blue)" aria-hidden="true" />
                <h3>Quiet hours and daily digest</h3>
                <p>
                  Hold non-critical alerts overnight without losing urgent incidents, and
                  batch low-priority updates into a single digest.
                </p>
              </div>
              <div className="ix-sim-item">
                <div className="ix-sim-item-copy">
                  <strong>22:00 to 07:00 schedule</strong>
                  <small>Critical alerts bypass hold</small>
                </div>
                <Badge variant="held" />
              </div>
            </Card>

            <Card className="ix-bento-half ix-bento-tile">
              <div>
                <BellRing size={20} strokeWidth={2} color="var(--ix-blue)" aria-hidden="true" />
                <h3>Escalation and fallback chain</h3>
                <p>
                  Deliver via Push first, fall back to SMS or Email on failure, and escalate
                  unacknowledged high/critical alerts on configurable timers.
                </p>
              </div>
              <div className="ix-sim-chain">
                <Badge variant="delivered" showDot={false}>Push</Badge>
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                <Badge variant="high" showDot={false}>SMS</Badge>
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                <Badge variant="normal" showDot={false}>Email</Badge>
              </div>
            </Card>

            <Card className="ix-bento-half ix-bento-tile">
              <div>
                <Languages size={20} strokeWidth={2} color="var(--ix-blue)" aria-hidden="true" />
                <h3>English, Tamil, and Tanglish triage</h3>
                <p>
                  Deterministic keyword rules combine with TF-IDF + Logistic Regression and
                  optional Ollama + pgvector feedback retrieval.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Badge variant="critical">Avasaram: server down</Badge>
                <Badge variant="high">Exam hall ticket</Badge>
                <Badge variant="low">Weekend sale</Badge>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* 5. Architecture SVG with stroke-dashoffset draw-in */}
      <section className="ix-section" id="architecture">
        <div className="ix-container">
          <div className="ix-section-head">
            <span className="ix-kicker">Architecture</span>
            <h2>Graceful fallback at every boundary</h2>
            <p>
              If embeddings or Ollama are unavailable, Intima-X continues routing with
              deterministic rules and local scikit-learn inference.
            </p>
          </div>

          <Card strong>
            <svg
              viewBox="0 0 960 180"
              role="img"
              aria-label="Intima-X pipeline architecture from ingestion to delivery router"
              style={{ width: '100%', height: 'auto', display: 'block' }}
            >
              <motion.path
                d="M170 90 H260 M430 90 H520 M690 90 H780"
                stroke="#0A6CDC"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
                initial={reducedMotion ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              />
              {[
                { x: 20, title: '1. Ingest API', sub: 'JWT / API key' },
                { x: 260, title: '2. Classifier', sub: 'Rules + ML + RAG' },
                { x: 520, title: '3. Noise Filter', sub: 'Dedupe + Quiet hours' },
                { x: 780, title: '4. Router', sub: 'Push -> SMS -> Email' },
              ].map((node) => (
                <g key={node.title} transform={`translate(${node.x}, 40)`}>
                  <rect
                    width="160"
                    height="100"
                    rx="16"
                    fill="rgba(255,255,255,0.88)"
                    stroke="#0A95F0"
                    strokeWidth="1.5"
                  />
                  <text
                    x="16"
                    y="44"
                    fill="#0A1F5C"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="Inter, Segoe UI, sans-serif"
                  >
                    {node.title}
                  </text>
                  <text
                    x="16"
                    y="70"
                    fill="#4A6492"
                    fontSize="12"
                    fontFamily="Inter, Segoe UI, sans-serif"
                  >
                    {node.sub}
                  </text>
                </g>
              ))}
            </svg>
          </Card>
        </div>
      </section>

      {/* 6. Measured Results (real numbers only) */}
      <section className="ix-section" id="results">
        <div className="ix-container">
          <div className="ix-section-head">
            <span className="ix-kicker">Measured evaluation</span>
            <h2>Verified on held-out and local benchmarks</h2>
            <p>
              All figures below come directly from Phase 7 evaluation scripts in this
              repository. Synthetic datasets are labeled explicitly.
            </p>
          </div>

          <div className="ix-results-grid">
            <Card className="ix-metric-card">
              <div className="ix-metric-head">
                <span>ML holdout accuracy</span>
                <ShieldCheck size={20} strokeWidth={2} color="var(--ix-blue)" aria-hidden="true" />
              </div>
              <div className="ix-metric-value">
                <CountUpNumber target={85.4} suffix="%" decimals={1} />
              </div>
              <div className="ix-metric-caption">
                Measured on 48 synthetic EN/Tamil/Tanglish holdout alerts
              </div>
            </Card>

            <Card className="ix-metric-card">
              <div className="ix-metric-head">
                <span>Hybrid rules + ML</span>
                <ShieldCheck size={20} strokeWidth={2} color="var(--ix-blue)" aria-hidden="true" />
              </div>
              <div className="ix-metric-value">
                <CountUpNumber target={83.3} suffix="%" decimals={1} />
              </div>
              <div className="ix-metric-caption">
                Measured on 48 synthetic holdout alerts (0 training overlap)
              </div>
            </Card>

            <Card className="ix-metric-card">
              <div className="ix-metric-head">
                <span>Noise reduction</span>
                <GitMerge size={20} strokeWidth={2} color="var(--ix-blue)" aria-hidden="true" />
              </div>
              <div className="ix-metric-value">
                <CountUpNumber target={42.9} suffix="%" decimals={1} />
              </div>
              <div className="ix-metric-caption">
                Measured on a 7-alert synthetic test stream (2 suppressed, 1 held)
              </div>
            </Card>

            <Card className="ix-metric-card">
              <div className="ix-metric-head">
                <span>Failed requests</span>
                <BellRing size={20} strokeWidth={2} color="var(--ix-delivered)" aria-hidden="true" />
              </div>
              <div className="ix-metric-value">
                <CountUpNumber target={0} suffix="/100" />
              </div>
              <div className="ix-metric-caption">
                Measured across 100 concurrent POST /alerts requests (15.39 req/s)
              </div>
            </Card>
          </div>
        </div>
      </section>
    </>
  )
}
