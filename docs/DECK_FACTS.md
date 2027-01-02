# Intima-X Repository Audit & Verified Facts (`PS-071`)

Generated directly from repository source files and installed environment on `main` (`4d4a929`).

## 1. Verified Technology Stack

- **Backend framework:** Python 3.10.10 (`.venv`), **FastAPI `0.162.5`**, **Uvicorn `0.54.0`**, **Pydantic `2.14.4`**, **Pydantic-Settings `2.15.0`** (`backend/requirements.txt`, `backend/app/main.py`)
- **Database & ORM:** **PostgreSQL 16** (`pgvector/pgvector:pg16` in `docker-compose.yml`), **SQLAlchemy `2.0.59`**, **psycopg `3.x`**, **pgvector `0.5.1`** (`backend/app/db.py`)
- **Migrations:** **Alembic `1.20.1`** (`backend/migrations/versions/0001` through `0006_align_user_api_keys`)
- **Auth & Security:** **Argon2id** password hashing (`pwdlib[argon2]` `0.3.1`), **HS256 JWT** (`PyJWT` `2.15.1`, default 30-min expiry), **SlowAPI `0.1.10`** rate limiting (`10/min` auth, `60/min` `/ingest`), **SHA-256** per-user webhook API keys, `hmac.compare_digest` global key check, optional **Fernet** encryption at rest (`cryptography` `51.0.1`, `enc:v1:` prefix), strict CORS allowlist + security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`) (`backend/app/security.py`, `backend/app/crypto.py`, `backend/app/main.py`)
- **ML & Embeddings:** **scikit-learn `1.7.2`** (`TfidfVectorizer` + `LogisticRegression`, `ML_CONFIDENCE_THRESHOLD = 0.55`), optional **Ollama** (`/api/generate` JSON mode), optional **sentence-transformers** (`intfloat/multilingual-e5-small`, 384-d) stored in `pgvector` (`backend/app/classifier.py`, `backend/app/embeddings.py`, `backend/scripts/train_classifier.py`)
- **Frontend:** **React `19.3.1`**, **TypeScript `5.8.3`**, **Vite `8.4.0`**, **React Router `7.18.7`**, **motion `15.0.3`**, **GSAP `3.15.1`**, **lucide-react `1.96.0`** (`frontend/package.json`)
- **Charts library:** **Recharts `3.11.3`** (`frontend/src/components/ui/Charts.tsx`, `frontend/src/pages/DashboardPage.tsx`)
- **Containerization:** **Docker Compose** (`db`: `pgvector/pgvector:pg16`, `api`: `backend/Dockerfile`, `web`: `frontend/Dockerfile` + Nginx) (`docker-compose.yml`)
- **CI:** **GitHub Actions** (`.github/workflows/ci.yml`: backend `pytest -v`, frontend `npm ci`, `npm run lint`, `npm run build`)
- **Android Companion (Source only):** Kotlin `NotificationListenerService` project in `android/` (`com.intimax.listener`); not compiled here (no Android SDK/Gradle installed on host).

## 2. Real Modules in Repository

| Module | What it does | File path(s) |
|---|---|---|
| API & Auth | FastAPI app factory, CORS, security headers, JWT auth, rate limiting, worker loop | `backend/app/main.py`, `backend/app/security.py`, `backend/app/config.py` |
| Encryption at Rest | Optional Fernet `enc:v1:` text encryption/decryption when `DATA_ENCRYPTION_KEY` is set | `backend/app/crypto.py` |
| Database & Persistence | SQLAlchemy 2 ORM, pgvector `EmbeddingVector(384)` queries, account-scoped CRUD | `backend/app/db.py`, `backend/migrations/versions/0001..0006` |
| Urgency Classifier | Custom user rules, EN/Tamil/Tanglish keyword rules, semantic feedback override, ML, Ollama | `backend/app/classifier.py`, `backend/scripts/train_classifier.py` |
| Embeddings & RAG | Lazy `intfloat/multilingual-e5-small` or Ollama `/api/embed` with safe `None` fallback | `backend/app/embeddings.py` |
| Deduplication | 30-min sliding window: SHA-256 exact fingerprint, 384-d semantic cosine (`>= 0.86`), word-count near-duplicate (`>= 0.75`) | `backend/app/dedupe.py` |
| Quiet Hours & Digest | Overnight window support (e.g. `22:00`–`07:00`), critical bypass, release & low-priority daily digest | `backend/app/quiet_hours.py`, `backend/app/service.py` |
| Routing & Escalation | `push -> sms -> email` fallback chain, backoff retries (`30s * 2^retry`, max 3), ack-based escalation timers | `backend/app/router.py`, `backend/app/service.py` |
| Channel Adapters | `ChannelAdapter` protocol: `SimulatedChannel` (default), `FcmPushChannel`, `WebPushChannel`, `TwilioSmsChannel`, `TelegramChannel`, `SmtpEmailChannel` | `backend/app/channels.py` |
| Web Frontend | Landing page, split Login/Signup, and 8-view Workspace (`Overview`, `Send alert`, `Alerts`, `Delivery log`, `Feedback`, `Custom rules`, `Webhooks`, `Settings`) | `frontend/src/App.tsx`, `frontend/src/pages/*`, `frontend/src/components/ui/*` |
| Android Listener | Kotlin `NotificationListenerService` forwarding device notifications to `POST /ingest` via `X-API-Key` | `android/app/src/main/java/com/intimax/listener/*` |

## 3. Urgency Pipeline & Fallback Order

`classify(text, feedback_examples, query_embedding, custom_rules)` in `backend/app/classifier.py`:
1. **User custom keyword rules** (`user_rules` table, case-insensitive substring) → `user_rule:<keyword>`
2. **Predefined EN / Tamil / Tanglish keyword rules** (`CRITICAL_RULES`, `HIGH_RULES`, `LOW_RULES`, regex word boundaries for ASCII) → matched keyword
3. **Semantic feedback RAG override** (`AlertFeedback` retrieved via pgvector cosine distance or in-memory cosine; if `similarity >= 0.88`) → `feedback_rag:<sim>`
4. **ML classifier** (optional `backend/models/urgency_clf.joblib`, TF-IDF + Logistic Regression; accepted if `confidence >= 0.55`) → `ml:<conf>`
5. **Local Ollama LLM** (optional, only if `OLLAMA_MODEL` is configured; receives top-3 `relevant_feedback` RAG examples) → `ollama`
6. **Safe fallback** (when ML/Ollama are missing, offline, or low-confidence) → `"normal"` (`needs_ml=True`). Delivery never stops.

## 4. Duplicate Detection, Quiet Hours & Channel Chain

- **Duplicate detection (`backend/app/dedupe.py`, `backend/app/db.py`):** 30-minute window (`DEDUPE_WINDOW_MINUTES = 30`), scoped per `user_id`:
  1. **Exact:** SHA-256 of normalized lowercase `\w+` tokens (`dedupe_kind="exact"`).
  2. **Semantic:** 384-d embedding cosine similarity `>= 0.86` (`SEMANTIC_DUPLICATE_THRESHOLD`, `pgvector` `<=>` on PostgreSQL or Python cosine on SQLite, `dedupe_kind="semantic"`).
  3. **Near-duplicate lexical fallback:** Word-count cosine similarity `>= 0.75` (`NEAR_DUPLICATE_THRESHOLD`, `dedupe_kind="near"`).
- **Quiet hours (`backend/app/quiet_hours.py`, `backend/app/service.py`):** Default `22:00` to `07:00` (supports cross-midnight). Non-critical alerts are marked `held` until released (`POST /users/me/release`). **Critical alerts always bypass quiet hours.** Low-priority alerts during active hours batch into `digest_pending` when `digest_enabled=True` (`POST /users/me/digest`).
- **Channel chain (`CHANNEL_CHAIN = ("push", "sms", "email")`):**
  - **Default:** `SimulatedChannel` for all 3 slots (always labeled `Simulated` in `/channels` and UI).
  - **Optional live Push:** `FcmPushChannel` (`FCM_SERVER_KEY` + user `fcm_token`) or `WebPushChannel` (`WEBPUSH_ENDPOINT`).
  - **Optional live SMS:** `TwilioSmsChannel` (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` + user `phone_number`) or `TelegramChannel` (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).
  - **Optional live Email:** `SmtpEmailChannel` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`).

## 5. Database Schema (`backend/app/db.py` & `backend/migrations/versions/0001..0006`)

- **`users`**: `user_id` (PK), `email` (unique), `password_hash`, `quiet_start`, `quiet_end`, `digest_enabled`, `escalation_delay_seconds`, `phone_number`, `fcm_token`, `is_active`
- **`alerts`**: `id` (PK), `user_id` (FK), `source`, `text`, `fingerprint`, `urgency`, `matched_rule`, `needs_ml`, `status`, `duplicate_of`, `dedupe_kind`, `simulate_failures` (JSON), `received_at`, `delivered_via`, `acknowledged_at`, `escalation_step`, `next_escalation_at`, `retry_count`, `next_retry_at`, `digest_sent_at`, `embedding` (`VECTOR(384)`)
- **`delivery_attempts`**: `id` (PK), `alert_id` (FK), `channel`, `status`, `error`, `attempted_at`
- **`alert_feedback`**: `id` (PK), `alert_id` (FK), `user_id` (FK), `predicted_urgency`, `corrected_urgency`, `comment`, `created_at`, `embedding` (`VECTOR(384)`)
- **`user_api_keys`**: `id` (PK), `user_id` (FK), `label`, `key_hash` (unique SHA-256), `key_prefix`, `is_active`, `created_at`, `last_used_at` (plus legacy nullable `name`, `revoked_at` in migrated DB)
- **`user_rules`**: `id` (PK), `user_id` (FK), `keyword`, `urgency`, `created_at`

## 6. API Endpoints (`backend/app/main.py`)

- `GET /health`, `GET /health/ready`
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `POST /alerts`, `POST /ingest` (`X-API-Key` global or per-user), `GET /alerts`, `GET /alerts/{alert_id}`, `GET /alerts/{alert_id}/attempts`
- `POST /alerts/{alert_id}/acknowledge`, `POST /alerts/{alert_id}/feedback`, `POST /alerts/{alert_id}/retry`
- `GET /deliveries`, `GET /channels`, `GET /metrics`
- `PUT /users/me/quiet-hours`, `PUT /users/me/preferences`, `POST /users/me/release`, `POST /users/me/digest`
- `GET/POST /users/me/rules`, `DELETE /users/me/rules/{rule_id}`
- `GET/POST /users/me/api-keys`, `DELETE /users/me/api-keys/{key_id}`
- `POST /workers/escalate`, `POST /workers/retry`

## 7. Older Deck Items NOT Built (or Changed)

- **Java 17 / Spring Boot / Maven / Quartz / Spring AI / LangChain4j / H2 / Thymeleaf / Chart.js / JUnit / Mockito / Micrometer** (in Review 0 & Review 1): **Not used / Replaced** — built with **Python 3.10 + FastAPI + SQLAlchemy 2 + React/TypeScript + Recharts + pytest**.
- **Redis / RabbitMQ queue** (in Review 0 & Review 1): **Not built** — uses synchronous FastAPI processing + PostgreSQL-backed background `asyncio` worker loop for escalation/retries (`worker_interval_seconds=15`).
- **Compiled Android APK / Live Google & GitHub OAuth / Forgot-password email flow**: **Not built** — `android/` contains uncompiled Kotlin source (no Android SDK on host); Login/Signup OAuth buttons are explicitly disabled with a note.
- **`k6` CLI execution**: `backend/scripts/k6_load_test.js` exists, but `k6` CLI is not installed on this Windows host.

## 8. Step 2 Real Measurements

### Backend Tests
- Command: `.\.venv\Scripts\python.exe -m pytest -v`
- Result: **`44 passed, 2 warnings in 98.13s`** (`0 failed`, `0 skipped`).

### Frontend Checks
- `npm ci`: `added 215 packages, and audited 216 packages in 2m` (`found 0 vulnerabilities`).
- `npm run lint` (`oxlint`), `npm test` (`vitest run`), `npm run build` (`tsc --noEmit && vite build`): see verification output below.

### Docker Compose
- Command: `docker compose up --build -d`
- Result: **Failed** — Docker Desktop daemon is not running on this host (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.`).

### Classifier Training (`backend/scripts/train_classifier.py`)
- **Dataset:** `backend/data/urgency_dataset.csv` (**180 synthetic rows** across English, Tamil, and Tanglish; not production traffic).
- **Split:** `144` train / `36` test (stratified 80/20).
- **Accuracy:** `0.92` (`92%`) on the 36-row split (`macro avg F1: 0.92`).
- Per-class (36-row test split): `critical` P=1.00 R=0.89 F1=0.94 (support 9); `high` P=0.80 R=0.89 F1=0.84 (9); `normal` P=0.89 R=0.89 F1=0.89 (9); `low` P=1.00 R=1.00 F1=1.00 (9).
- Confusion matrix (`[critical, high, normal, low]`): `[[8, 1, 0, 0], [0, 8, 1, 0], [0, 1, 8, 0], [0, 0, 0, 9]]`.

### Held-Out Comparison (`backend/scripts/evaluate_system.py`)
- **Holdout set:** `backend/data/urgency_holdout.csv` (**48 synthetic rows**, 12 per class, 0 overlap with 180-row training set).

| Variant | Accuracy | Macro F1 | Confusion Matrix (`[critical, high, normal, low]`) |
|---|---|---|---|
| `rules_only` | `0.8333` (`83.3%`) | `0.8433` | `[[9, 0, 3, 0], [0, 10, 2, 0], [0, 0, 12, 0], [0, 0, 3, 9]]` |
| `ml_only` (TF-IDF + LR) | `0.8542` (`85.4%`) | `0.8443` | `[[12, 0, 0, 0], [0, 11, 1, 0], [0, 5, 6, 1], [0, 0, 0, 12]]` |
| `hybrid_rules_ml` | `0.8333` (`83.3%`) | `0.8433` | `[[9, 0, 3, 0], [0, 10, 2, 0], [0, 0, 12, 0], [0, 0, 3, 9]]` |

- **Per-class (`rules_only` & `hybrid_rules_ml`):** `critical` P=1.00 R=0.75 F1=0.86; `high` P=1.00 R=0.83 F1=0.91; `normal` P=0.60 R=1.00 F1=0.75; `low` P=1.00 R=0.75 F1=0.86.
- **Per-class (`ml_only`):** `critical` P=1.00 R=1.00 F1=1.00; `high` P=0.69 R=0.92 F1=0.79; `normal` P=0.86 R=0.50 F1=0.63; `low` P=0.92 R=1.00 F1=0.96.

### Noise, Delivery & Latency Evaluation (`backend/evaluate.py`)
- **Machine:** `Windows-10-10.0.26300-SP0`, `AMD64 Family 23 Model 160 Stepping 0`, 8 CPUs, Python `3.10.10` (SQLite in-process benchmark, `embeddings_enabled=False`).
- **Stream:** 38 synthetic alerts (20 unique daytime, 6 exact duplicates, 4 near-duplicates, 6 night-time non-critical, 2 night-time critical; simulated channel failures included).
- **Intima-X:** `38` alerts → `20` delivered, `10` suppressed, `6` held (all `6` released at `07:30`), `2` failed (all 3 channels simulated down). **Noise reduction:** `42.1%`. **Delivery success:** `90.9%` (`20 / (20 + 2)`). **Fallbacks used:** `7`. **Latency:** `239.69 ms` average, `257.38 ms` p95. **Throughput:** `4.2 alerts/s`.
- **Push-only baseline (same 38-alert stream):** `0.0%` noise reduction, `29` delivered, `9` failed, `76.3%` delivery success.

## 9. Live Cloud Deployment (Verified 2027-01-02)
- **Frontend (Vercel):** `https://frontend-eight-snowy-51.vercel.app` (`VITE_API_BASE_URL=https://intima-x-api.onrender.com`, `frontend/vercel.json`)
- **Backend (Render Docker):** `https://intima-x-api.onrender.com` (`GET /health` -> `200 OK`, `render.yaml`, `backend/Dockerfile`)
- **Database (Render PostgreSQL 16):** `intima-x-db` (`alembic upgrade head` applied `0001` through `0006`, including `0003_pgvector_embeddings`)
