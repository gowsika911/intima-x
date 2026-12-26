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

export type EvaluationHighlight = {
  id: string
  kicker: string
  metric: string
  caption: string
  description: string
  highlighted?: boolean
  points: string[]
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
    href: '#evaluation',
  },
]

export const REEL_SCENES: ReelScene[] = [
  {
    id: 'triage',
    kicker: 'STAGE 01 · URGENCY TRIAGE',
    title: 'Classify English, Tamil, and Tanglish alerts',
    description:
      'User-defined custom rules and predefined keywords run first, followed by TF-IDF + Logistic Regression, semantic RAG feedback, and optional local Ollama.',
    badge: 'critical',
    badgeLabel: 'Critical',
    sampleText: 'Avasaram: primary database node unreachable',
    sampleMeta: 'Matched rule: avasaram · 2 ms',
    steps: [
      { label: 'Custom & core rules', detail: 'Matched "avasaram" -> Critical', status: 'done' },
      { label: 'ML / pgvector RAG', detail: 'TF-IDF + feedback similarity >= 0.88', status: 'active' },
      { label: 'Local Ollama fallback', detail: 'Defaults to Normal if models are offline', status: 'done' },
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
    kicker: 'STAGE 04 · FALLBACK & ESCALATION',
    title: 'Deliver across Push, SMS, and Email',
    description:
      'When Push fails or an urgent alert remains unacknowledged, Intima-X walks your channel chain (FCM/Web Push, Twilio/Telegram SMS, SMTP Email) with backoff retries.',
    badge: 'delivered',
    badgeLabel: 'Delivered via SMS',
    sampleText: 'Payment gateway timeout on checkout cluster',
    sampleMeta: 'Push failed -> escalated to SMS in 120s',
    steps: [
      { label: 'Push attempt', detail: 'FCM / Web Push / Simulated adapter', status: 'done' },
      { label: 'SMS fallback', detail: 'Twilio / Telegram / Simulated adapter', status: 'active' },
      { label: 'Email tier', detail: 'SMTP / Simulated standby on escalation', status: 'done' },
    ],
  },
]

export const SECURITY_ROWS: SecurityRow[] = [
  {
    id: 'auth',
    title: 'Argon2id password hashing and HS256 JWT sessions',
    summary:
      'User passwords are hashed with Argon2id via pwdlib. Workspace routes enforce signed bearer tokens, and production refuses weak or placeholder secrets.',
  },
  {
    id: 'isolation',
    title: 'Account-scoped isolation and optional Fernet encryption at rest',
    summary:
      'Every alert, rule, API key, and feedback vector is scoped by user_id. When DATA_ENCRYPTION_KEY is set, alert text is encrypted with Fernet before storage.',
  },
  {
    id: 'ingest',
    title: 'SHA-256 webhook keys, hmac verification, and SlowAPI rate limits',
    summary:
      'Per-user webhook keys are stored as SHA-256 hashes (shown once at creation), global ingestion keys use hmac.compare_digest, and auth/ingest routes are rate-limited.',
  },
  {
    id: 'cors',
    title: 'Strict CORS allowlists, headers, and local Ollama privacy',
    summary:
      'Wildcard CORS origins are stripped in production alongside nosniff and X-Frame-Options DENY headers. Optional Ollama inference runs locally so alert text stays private.',
  },
]

export const EVALUATION_HIGHLIGHTS: EvaluationHighlight[] = [
  {
    id: 'triage',
    kicker: 'HELD-OUT CLASSIFICATION',
    metric: '85.4%',
    caption: 'ML accuracy on 48 synthetic holdout rows',
    description:
      'Evaluated on a separate English, Tamil, and Tanglish test set with zero overlap against the 180-row training corpus.',
    points: [
      'Rules-only baseline: 83.3% accuracy',
      'Hybrid rules + ML: 83.3% accuracy',
      'Safe Normal fallback if models time out',
    ],
  },
  {
    id: 'noise',
    kicker: 'NOISE REDUCTION & ROUTING',
    metric: '42.9%',
    caption: 'Noise reduced in 7-alert pipeline test',
    description:
      'Exact SHA-256 fingerprints, 384-d pgvector deduplication, quiet hours, and low-priority daily digests filter routine noise.',
    highlighted: true,
    points: [
      '30-minute semantic dedupe window',
      'Critical alerts bypass quiet hours',
      'Push -> SMS -> Email fallback & timers',
    ],
  },
  {
    id: 'throughput',
    kicker: 'CONCURRENT BENCHMARK',
    metric: '0 / 100',
    caption: 'Failed requests at 15.39 req/s',
    description:
      'Measured locally across 100 concurrent POST /alerts requests against FastAPI and PostgreSQL 16 with pgvector.',
    points: [
      'Median latency: 312.7 ms',
      'Simulated adapters active by default',
      'Optional SMTP, Web Push, and Telegram',
    ],
  },
]
