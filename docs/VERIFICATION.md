# Intima-X Step 1 Verification Report

Date: 2026-12-25  
Branch: `main` (at commit `aa5b08a` + Step 1 root-cause fixes)

## 1. Summary

All backend tests, linters, type checks, Alembic migrations on a fresh PostgreSQL container, classifier training/evaluation, frontend lint/build, and end-to-end browser QA flows were executed and verified.

One environment blocker was observed:
- `docker compose up --build` failed while pulling base images (`python:3.12-slim`, `node:22-alpine`, `nginx:1.27-alpine`) from `auth.docker.io` due to `tls: failed to verify certificate: x509: certificate signed by unknown authority` in the local Docker Desktop environment.
- The cached `pgvector/pgvector:pg16` database container started cleanly via `docker compose up -d db --wait`, and the backend (`uvicorn`) + frontend (`vite`) ran locally against that fresh PostgreSQL instance for full browser QA.

## 2. Root-Cause Fixes Applied During Step 1

1. **`backend/alembic.ini`**: Changed `script_location = migrations` and `prepend_sys_path = .` to `%(here)s/migrations` and `%(here)s` so `alembic -c backend/alembic.ini upgrade head` runs from the repository root (where `.env` resides) without failing on missing `migrations` or falling back to SQLite.
2. **`mypy backend` (9 errors fixed)**:
   - `backend/app/service.py`: Added explicit `None` checks on `db.get_alert(...)` before passing to `deliver(...)` and returning.
   - `backend/app/main.py`: Added a typed `_rate_limit_handler` wrapper for `RateLimitExceeded` and `None` checks after `db.get_alert(...)` in `retry_delivery`.
   - `backend/tests/test_units.py`: Added `is not None` assertions before indexing `find_duplicate(...)` results.
3. **`ruff check .` (60 errors fixed)**:
   - Fixed import ordering (`I001`), line lengths (`E501`), `Depends()` in default arguments (`B008` via `Annotated`), `zip(..., strict=True)` (`B905`), and single-line colon/semicolon formatting (`E701`/`E702`) across `backend/app/`, `backend/migrations/`, `backend/scripts/`, `backend/demo.py`, and `backend/tests/`.
   - Kept `timezone.utc` with `# noqa: UP017` in `backend/app/security.py` for Python 3.10 compatibility.

## 3. Command Results

### Backend (`pytest`, `ruff`, `mypy`)
- `.\.venv\Scripts\python.exe -m ruff check .`:
  `All checks passed!`
- `.\.venv\Scripts\python.exe -m mypy backend`:
  `Success: no issues found in 22 source files`
- `.\.venv\Scripts\python.exe -m pytest -v`:
  `32 passed, 2 warnings in 8.01s`

### Fresh PostgreSQL & Alembic Migration
- Reset volumes and started fresh `pgvector/pgvector:pg16`:
  `docker compose down -v` -> `docker compose up -d db --wait` (Container `intima-x-db` Healthy)
- `.\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini upgrade head`:
  - `Context impl PostgresqlImpl.`
  - `Running upgrade  -> 0001_initial_schema`
  - `Running upgrade 0001_initial_schema -> 0002_feedback_acknowledgement, Add user feedback and alert acknowledgement metadata.`
- `.\.venv\Scripts\python.exe -m alembic -c backend/alembic.ini current`:
  `0002_feedback_acknowledgement (head)`

### Classifier Training & Evaluation
Note: The 180-row EN/Tamil/Tanglish dataset (`backend/data/urgency_dataset.csv`) is **synthetic** and is a development baseline, not production validation.
- Command: `.\.venv\Scripts\python.exe backend/scripts/train_classifier.py`
- Output:
  - Dataset rows: `180` (Train: `144`, Test: `36`, stratified 80/20 split)
  - Accuracy: `0.92` (`macro avg` F1: `0.92`, `weighted avg` F1: `0.92`)
  - Per-class F1 (`support=9` each): `critical` `0.94`, `high` `0.84`, `normal` `0.89`, `low` `1.00`
  - Confusion matrix (rows=actual, cols=predicted):
    `[[8, 1, 0, 0], [0, 8, 1, 0], [0, 1, 8, 0], [0, 0, 0, 9]]`
  - Artifacts saved to `backend/models/`

### Frontend (`npm ci`, `npm run lint`, `npm run build`)
- `npm ci`: `added 87 packages, and audited 88 packages ... found 0 vulnerabilities`
- `npm run lint` (`oxlint`): `Found 0 warnings and 0 errors. Finished in 50ms on 15 files with 104 rules`
- `npm run build` (`tsc --noEmit && vite build`): `33 modules transformed`, built in `416ms` (`dist/index.html`, `dist/assets/*.css`, `dist/assets/*.js`)

### Docker Compose Full-Stack Build
- Command: `docker compose up --build -d`
- Result: **Blocked** on pulling `python:3.12-slim`, `node:22-alpine`, and `nginx:1.27-alpine`:
  `failed to authorize: failed to fetch anonymous token: Get "https://auth.docker.io/token?...": tls: failed to verify certificate: x509: certificate signed by unknown authority`
- Exact command for user once Docker Desktop trusts the proxy/root CA:
  `docker compose up --build`

## 4. End-to-End Browser QA (`http://localhost:5173` -> `http://127.0.0.1:8000`)

0 console errors and 0 failed network requests across all visited pages.

| Flow | Result | Screenshot |
|---|---|---|
| Landing page (`/`) | Loaded cleanly | [01-landing.png](screenshots/step1/01-landing.png) |
| Sign up (`/signup`) | Created `qa-step1@example.com` | [02-signup.png](screenshots/step1/02-signup.png) |
| Overview (`/app`) | Verified account badge & metrics | [03-overview.png](screenshots/step1/03-overview.png) |
| Log out & Log in (`/login`) | Redirected to `/login` and signed back in | — |
| Send alert (`/app/send`) | `Server down in production` -> `critical`, `delivered`, `push` | [04-send-alert.png](screenshots/step1/04-send-alert.png) |
| Acknowledge (`/app/alerts`) | Alert #1 acknowledged, button removed | [05-alerts-acknowledged.png](screenshots/step1/05-alerts-acknowledged.png) |
| Retry (`/app/alerts`) | Alert #2 (created with simulated failures via API) retried -> `delivered` | [06-alerts-retried.png](screenshots/step1/06-alerts-retried.png) |
| Delivery Log (`/app/deliveries`) | Shows 5 attempts (3 failed + retried push + alert #1 push) | [07-delivery-log.png](screenshots/step1/07-delivery-log.png) |
| Quiet Hours (`/app/settings`) | Updated `21:00`–`06:00`, saved, persisted after reload | [08-quiet-hours.png](screenshots/step1/08-quiet-hours.png) |

### UI Issues Noted for Later Phases
- At `862x722`, tables on `/app/alerts` and `/app/deliveries` overflow horizontally inside their cards (clipping `Details` header until scrolled).
- `/app/send` has no UI control to simulate channel failures (`simulate_failures`), so failed-alert creation required an API call before testing Retry in the UI.
- Minor pluralization copy: `1 alerts`, `1 attempts`.
