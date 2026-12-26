export type UseCaseItem = {
  title: string
  description: string
  href: string
}

export type FeatureCardItem = {
  id: string
  title: string
  description: string
}

export type WorkflowStepItem = {
  step: string
  id: string
  title: string
  description: string
}

export type UseCaseCardItem = {
  id: string
  tag: string
  title: string
  description: string
}

export type SecurityRow = {
  id: string
  title: string
  summary: string
}

export type SecurityPillarItem = {
  id: string
  title: string
  description: string
}

export type EvaluationMetricItem = {
  id: string
  label: string
  value: string
  sourceLabel: string
  detail: string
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

export const USE_CASES_LEFT: UseCaseItem[] = [
  {
    title: 'Critical Production Outage',
    description: 'Deliver server downtime and security alerts immediately, bypassing quiet hours.',
    href: '#use-cases',
  },
  {
    title: 'Important Academic Notifications',
    description: 'Classify exam hall tickets, deadlines, and campus updates in EN, Tamil, and Tanglish.',
    href: '#use-cases',
  },
]

export const USE_CASES_RIGHT: UseCaseItem[] = [
  {
    title: 'Payment Deadline Reminders',
    description: 'Escalate unacknowledged fee and billing alerts across Push, SMS, and Email.',
    href: '#use-cases',
  },
  {
    title: 'Urgent Business Communications',
    description: 'Collapse repeated status pings with pgvector while routing client escalations.',
    href: '#use-cases',
  },
]

export const FEATURE_CARDS: FeatureCardItem[] = [
  {
    id: 'classification',
    title: 'Smart Notification Classification',
    description:
      'Combine custom user rules, EN/Tamil/Tanglish keywords, TF-IDF + Logistic Regression, semantic RAG feedback, and optional local Ollama.',
  },
  {
    id: 'dedupe',
    title: 'Duplicate Detection using pgvector',
    description:
      'Catch identical retries with SHA-256 fingerprints and suppress paraphrased repeats using 384-dimension pgvector cosine similarity.',
  },
  {
    id: 'quiet-hours',
    title: 'Intelligent Quiet Hours',
    description:
      'Hold routine updates until your morning release window and batch low-priority items into a daily digest while critical alerts pass through.',
  },
  {
    id: 'delivery',
    title: 'Multi-channel Alert Delivery',
    description:
      'Deliver and escalate unacknowledged alerts along Push (FCM / Web Push), SMS (Twilio / Telegram), and Email (SMTP) with backoff retries.',
  },
]

export const WORKFLOW_STEPS: WorkflowStepItem[] = [
  {
    step: '01',
    id: 'receive',
    title: 'Receive Notifications',
    description: 'Ingest alerts from workspace forms, scoped webhook keys, or the Android listener.',
  },
  {
    step: '02',
    id: 'analyze',
    title: 'Analyze Content',
    description: 'Compute SHA-256 fingerprints and 384-d multilingual embeddings to detect repeats.',
  },
  {
    step: '03',
    id: 'classify',
    title: 'Classify Priority',
    description: 'Evaluate custom rules, predefined keywords, ML, pgvector RAG, and local Ollama.',
  },
  {
    step: '04',
    id: 'route',
    title: 'Route Alerts',
    description: 'Hold quiet-hours notices or deliver and escalate across Push, SMS, and Email.',
  },
]

export const USE_CASE_CARDS: UseCaseCardItem[] = [
  {
    id: 'outage',
    tag: 'Infrastructure',
    title: 'Critical production outage',
    description:
      'Production database and server-down alerts bypass quiet hours immediately and escalate if unacknowledged.',
  },
  {
    id: 'academic',
    tag: 'Campus & Exams',
    title: 'Important academic notifications',
    description:
      'Exam schedules, hall ticket notices, and urgent department updates in English, Tamil, and Tanglish are prioritized accurately.',
  },
  {
    id: 'payment',
    tag: 'Finance & Billing',
    title: 'Payment deadline reminders',
    description:
      'Fee due dates and gateway timeout notices fall back from Push to SMS and Email so critical deadlines are never missed.',
  },
  {
    id: 'business',
    tag: 'Operations',
    title: 'Urgent business communications',
    description:
      'Repeated monitoring chatter is collapsed within 30 minutes while genuine client escalations reach the right channel.',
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

export const SECURITY_PILLARS: SecurityPillarItem[] = [
  {
    id: 'auth',
    title: 'Secure authentication',
    description:
      'Argon2id password hashing, signed HS256 JWT sessions, and SHA-256 hashed per-user webhook API keys.',
  },
  {
    id: 'privacy',
    title: 'Data privacy',
    description:
      'Strict user_id isolation across every database query, with optional local Ollama inference so alert text stays on-host.',
  },
  {
    id: 'encrypted',
    title: 'Encrypted communication',
    description:
      'Hardened CORS allowlists, security headers, TLS-ready reverse proxy support, and optional Fernet encryption at rest.',
  },
  {
    id: 'preferences',
    title: 'User-controlled notification preferences',
    description:
      'Define personal keyword rules, quiet hours windows, daily digest behavior, and phone or FCM delivery targets.',
  },
]

export const EVALUATION_METRICS: EvaluationMetricItem[] = [
  {
    id: 'accuracy',
    label: 'Classification accuracy',
    value: '85.4%',
    sourceLabel: 'Measured (48-row synthetic holdout)',
    detail: 'TF-IDF + Logistic Regression on unseen EN/Tamil/Tanglish rows; Rules & Hybrid both scored 83.3%.',
  },
  {
    id: 'dedupe',
    label: 'Duplicate detection performance',
    value: '42.9%',
    sourceLabel: 'Measured (7-alert pipeline run)',
    detail: 'Combined noise reduction across SHA-256 fingerprints, 30-min pgvector deduplication, and quiet hours.',
  },
  {
    id: 'latency',
    label: 'Notification processing time',
    value: '312.7 ms',
    sourceLabel: 'Measured (100 concurrent requests)',
    detail: 'Median end-to-end POST /alerts latency against FastAPI and PostgreSQL 16 with pgvector.',
  },
  {
    id: 'reliability',
    label: 'Priority classification results',
    value: '0 / 100',
    sourceLabel: 'Measured (15.39 req/s benchmark)',
    detail: 'Zero failed requests under concurrent load, backed by safe Normal fallback when models are offline.',
  },
]

export const MODEL_COMPARISON_BARS = [
  { label: 'Rules-only baseline (synthetic holdout)', pct: 83.3 },
  { label: 'TF-IDF + Logistic Regression (synthetic holdout)', pct: 85.4 },
  { label: 'Hybrid Rules + ML (synthetic holdout)', pct: 83.3 },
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
    kicker: 'STAGE 02 · DEDUPLICATION',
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
    kicker: 'STAGE 03 · QUIET HOURS & DIGEST',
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
