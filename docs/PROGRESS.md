# Intima-X Development Progress

Last updated: 2026-12-26

## Step 1 Verification Complete

- Verified `ruff check .`, `mypy backend`, `pytest -v` (32 passed), `alembic -c backend/alembic.ini upgrade head` on fresh PostgreSQL (`pgvector/pgvector:pg16`), `backend/scripts/train_classifier.py` (180 synthetic rows, 0.92 test accuracy on 36-row split), and frontend `npm ci`, `npm run lint`, `npm run build`.
- Verified full manual browser flow (Sign up, Log out/in, Send alert, Acknowledge, Retry, Delivery Log, Quiet Hours) against local FastAPI + PostgreSQL. See [docs/VERIFICATION.md](VERIFICATION.md).
- `docker compose up --build` for `api` and `web` is blocked in this environment by an `x509: certificate signed by unknown authority` TLS error when pulling `python:3.12-slim`, `node:22-alpine`, and `nginx:1.27-alpine`.

- Phase 4: balanced synthetic English/Tamil/Tanglish urgency dataset, stratified TF-IDF + Logistic Regression training, evaluation artifacts, rule-first ML inference and safe fallback.
- Phase 5 foundation: optional local Ollama JSON classification after rules/ML, per-user correction storage, and lexical retrieval of reviewed feedback examples as prompt context. This is not vector RAG and does not use pgvector embeddings yet.
- Phase 6 foundation: account-scoped acknowledgement, manual retry of failed alerts, and feedback actions. Delivery providers remain simulated; there is no real SMS/email/push provider, background escalation scheduler or digest worker.
- Phase 7 foundation: full-stack Docker Compose (PostgreSQL, API, Nginx frontend), readiness health check, and GitHub Actions for Ruff/pytest/frontend lint/build. Load testing and production security review remain.
- Phase 8 foundation: consolidated setup, environment, limitations, verification and production checklist documentation. Screenshot-based accessibility/mobile QA still requires a local browser review.

## Phase status

| Phase | Implementation status | Verification status |
|---|---|---|
| 0 - Repository foundation | Complete and merged to main | User-reported verification recorded in project history |
| 1 - Backend foundation | Complete and merged to main | User-reported 21 tests, PostgreSQL migration and health check passed |
| 2 - React foundation | Complete and merged to main | User-reported frontend build and lint passed |
| 3 - Dashboard | Complete and merged to main | User-reported 23 backend tests, frontend build/lint and UI review |
| 4 - ML classifier | Implemented on this branch | GitHub Actions backend tests passed at branch head; local model training and metric review remain pending |
| 5 - pgvector embeddings + RAG + Feedback UI | Implemented on `phase-5-pgvector-multilingual-rag` | Verified `0003_pgvector_embeddings` on PostgreSQL, 34 pytest tests, ruff, mypy, frontend lint/build, and Feedback modal UI persistence |
| 6 - Escalation, digest, backoff & adapters | Implemented on `phase-6-escalation-digest-adapters` | Verified `0004_escalation_digest_backoff` on PostgreSQL, 37 pytest tests, ruff, mypy, frontend lint/build, and Settings/Deliveries UI |
| 7 - Held-out evaluation, load test & security | Implemented on `phase-7-evaluation-security-loadtest` | Verified 39 pytest tests, ruff, mypy, 48-row synthetic holdout evaluation (`docs/EVALUATION.md`), CORS/secret hardening, and 100-req HTTP benchmark (`k6` script ready; `k6` CLI not installed locally) |
| 8 - Final UI QA, README & Review Notes | Implemented on `phase-a..d` (`phase-d-qa`) | Verified `oxlint` (0 warnings/errors), Vitest (5 passed), Playwright + axe-core (passed across 1440/1024/768/390 px), `README.md` screenshots, and `docs/REVIEW_NOTES.md` |
| 9 - Webhooks, Custom Rules, FCM/Twilio & Encryption | Merged to `main` (`e85bcab`) | Verified `0005_integrations_rules_devices` on PostgreSQL, `ruff`, `mypy`, 44 pytest tests, and frontend `oxlint` / `vitest` / `vite build` |
| 10 - Android NotificationListenerService Client | Merged to `main` (`f7f96b6`) | Kotlin Android Studio project added in `android/`; APK build requires Android Studio / Android SDK |

## Local verification commands (Windows)

From repository root:
~~~cmd
py -3.13 -m pip install -r backend/requirements.txt
py -3.13 -m alembic upgrade head
py -3.13 backend/scripts/train_classifier.py
py -3.13 -m pytest -v
~~~

From frontend/:
~~~cmd
npm ci
npm run lint
npm run build
~~~

Full-stack containers:
~~~cmd
docker compose config
docker compose up --build
~~~

## Known limitations before production

- Training corpus is small and synthetic; it is not a validated Tamil/Tanglish model.
- Ollama is optional and only used when OLLAMA_MODEL is configured. Failure times out and returns to the safe fallback.
- Feedback retrieval is lexical top-match retrieval, not embedding/vector RAG.
- Push/SMS/Email are simulated. Retry clears injected simulated failures for demonstration; no real provider call occurs.
- No scheduled escalation/digest worker, no real provider integration, no load-test results and no user-facing web-push permission workflow yet.
- Screenshot-based visual/accessibility QA must be performed in a local browser at desktop and mobile widths.

## Verification policy

Only mark tests, builds, containers, or deployment as passing after their results are observed in CI or the user's local environment. Repository source inspection alone is not test execution.
