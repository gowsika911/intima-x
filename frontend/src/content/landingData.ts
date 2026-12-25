export type UseCaseItem = {
  title: string
  description: string
  href: string
}

export type ReelScene = {
  id: string
  kicker: string
  title: string
  description: string
  badge: 'critical' | 'suppressed' | 'held' | 'delivered'
  badgeLabel: string
  sampleText: string
  sampleMeta: string
  steps: { label: string; detail: string; status: 'done' | 'active' }[]
}

export type SecurityRow = {
  id: string
  title: string
  summary: string
}

export type PricingTier = {
  id: string
  name: string
  monthlyPrice: string
  yearlyPrice: string
  period: string
  description: string
  highlighted?: boolean
  ctaLabel: string
  features: string[]
}

export const USE_CASES_LEFT: UseCaseItem[] = [
  {
    title: 'On-Call Infrastructure',
    description: 'Catch production outages immediately while collapsing repeated monitoring pings.',
    href: '#features',
  },
  {
    title: 'Campus & Exam Operations',
    description: 'Route hall ticket, fee, and schedule updates in English, Tamil, and Tanglish.',
    href: '#features',
  },
]

export const USE_CASES_RIGHT: UseCaseItem[] = [
  {
    title: 'Quiet-Hours Protection',
    description: 'Hold routine notices overnight until 07:00 while allowing critical alerts through.',
    href: '#security',
  },
  {
    title: 'Multi-Channel Escalation',
    description: 'Fall back from Push to SMS and Email automatically when alerts stay unacknowledged.',
    href: '#pricing',
  },
]

export const REEL_SCENES: ReelScene[] = [
  {
    id: 'triage',
    kicker: 'SCENE 01 · URGENCY TRIAGE',
    title: 'Classify English, Tamil, and Tanglish alerts',
    description:
      'Deterministic keyword rules run first, followed by TF-IDF + Logistic Regression and optional Ollama with pgvector feedback retrieval.',
    badge: 'critical',
    badgeLabel: 'Critical',
    sampleText: 'Avasaram: primary database node unreachable',
    sampleMeta: 'Matched rule: avasaram · 2 ms',
    steps: [
      { label: 'Rule match', detail: 'Matched "avasaram" -> Critical', status: 'done' },
      { label: 'ML / RAG standby', detail: 'TF-IDF + pgvector feedback ready', status: 'active' },
      { label: 'Safe fallback', detail: 'Defaults to Normal if models time out', status: 'done' },
    ],
  },
  {
    id: 'dedupe',
    kicker: 'SCENE 02 · DEDUPLICATION',
    title: 'Collapse exact and semantic duplicates',
    description:
      'SHA-256 fingerprints catch identical retries instantly, and 384-dimension pgvector embeddings suppress paraphrased repeats within 30 minutes.',
    badge: 'suppressed',
    badgeLabel: 'Suppressed',
    sampleText: 'DB node unreachable (retry #2 from monitor-b)',
    sampleMeta: 'Semantic cosine 0.91 -> merged into Alert #104',
    steps: [
      { label: 'Fingerprint check', detail: '30-minute sliding window lookup', status: 'done' },
      { label: 'pgvector HNSW', detail: 'Cosine similarity 0.91 >= 0.86', status: 'done' },
      { label: 'Noise suppressed', detail: 'Linked to original Alert #104', status: 'active' },
    ],
  },
  {
    id: 'quiet',
    kicker: 'SCENE 03 · QUIET HOURS & DIGEST',
    title: 'Hold routine updates until morning',
    description:
      'Normal alerts pause during your configured quiet-hours window, and low-priority updates batch into a single daily digest.',
    badge: 'held',
    badgeLabel: 'Held until 07:00',
    sampleText: 'Weekly department schedule and library hours updated',
    sampleMeta: 'Received at 23:30 · Scheduled release 07:00',
    steps: [
      { label: 'Quiet window', detail: '22:00 to 07:00 active', status: 'done' },
      { label: 'Non-critical hold', detail: 'Parked in release queue', status: 'active' },
      { label: 'Low-priority digest', detail: 'Batched for single summary delivery', status: 'done' },
    ],
  },
  {
    id: 'routing',
    kicker: 'SCENE 04 · FALLBACK & ESCALATION',
    title: 'Deliver across Push, SMS, and Email',
    description:
      'When Push fails or an urgent alert remains unacknowledged, Intima-X walks your channel chain with exponential backoff retries.',
    badge: 'delivered',
    badgeLabel: 'Delivered via SMS',
    sampleText: 'Payment gateway timeout on checkout cluster',
    sampleMeta: 'Push failed -> escalated to SMS in 120s',
    steps: [
      { label: 'Push attempt', detail: 'Simulated Push unavailable', status: 'done' },
      { label: 'SMS fallback', detail: 'Delivered via SMS / Telegram adapter', status: 'active' },
      { label: 'Email tier', detail: 'Standby if unacknowledged', status: 'done' },
    ],
  },
]

export const SECURITY_ROWS: SecurityRow[] = [
  {
    id: 'auth',
    title: 'Argon2id password hashing and short-lived JWT sessions',
    summary:
      'User passwords are hashed with Argon2id via pwdlib. Workspace endpoints require a signed HS256 bearer token, and production refuses weak or placeholder secrets.',
  },
  {
    id: 'isolation',
    title: 'Strict account-scoped alert and delivery isolation',
    summary:
      'Every alert, delivery attempt, quiet-hours rule, and feedback vector is filtered by authenticated user_id. Cross-account lookups return 404.',
  },
  {
    id: 'ingest',
    title: 'Constant-time API key ingestion and SlowAPI rate limits',
    summary:
      'External producers authenticate with X-API-Key validated via hmac.compare_digest, protected by per-route rate limits on auth and ingestion.',
  },
  {
    id: 'cors',
    title: 'Explicit CORS allowlists and hardened HTTP headers',
    summary:
      'Wildcard CORS origins are stripped automatically and rejected in production, paired with nosniff, X-Frame-Options DENY, and strict referrer policies.',
  },
]

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: '$0',
    yearlyPrice: '$0',
    period: 'for local & student labs',
    description: 'Full local FastAPI + PostgreSQL + pgvector stack with simulated delivery channels.',
    ctaLabel: 'Start free',
    features: [
      'Rule + TF-IDF multilingual classifier',
      'Exact & pgvector duplicate suppression',
      'Quiet hours & daily digest queue',
      'Simulated Push, SMS, and Email adapters',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    monthlyPrice: '$19',
    yearlyPrice: '$15',
    period: 'per workspace / month',
    description: 'Live SMTP, Web Push, and Telegram adapters with configurable escalation timers.',
    highlighted: true,
    ctaLabel: 'Open workspace',
    features: [
      'Everything in Starter',
      'Live SMTP, Web Push & Telegram delivery',
      'Acknowledgement-based escalation timers',
      'pgvector feedback RAG with Ollama',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: 'Custom',
    yearlyPrice: 'Custom',
    period: 'for campus & operations teams',
    description: 'Dedicated PostgreSQL cluster, custom SLA routing rules, and direct engineering support.',
    ctaLabel: 'Contact team',
    features: [
      'Custom ingestion rate limits & API keys',
      'Dedicated pgvector index & model tuning',
      'Audit logs & security review package',
      'Direct email and phone onboarding',
    ],
  },
]
