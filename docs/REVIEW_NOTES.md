# Intima-X Review Notes (PS-071)

Last updated: 2026-12-25

These notes summarize verified results from the repository for project review slides. Every metric below comes from an executed command or test run in this workspace.

## 1. Problem & Pipeline Architecture
- **Goal:** Reduce notification fatigue while ensuring urgent alerts are never missed.
- **6-Stage Pipeline:**
  1. Authenticated ingestion (`JWT` / `X-API-Key` with rate limiting)
  2. Urgency classification (`Rules` -> `TF-IDF + Logistic Regression` -> optional `Ollama` + `pgvector` feedback RAG -> safe `normal` fallback)
  3. Exact (`SHA-256`) + semantic (`pgvector` 384-d cosine) deduplication within a 30-minute window
  4. Quiet-hours holding (critical alerts always bypass quiet hours)
  5. Daily digest batching for low-priority alerts
  6. Channel router (`Push -> SMS -> Email`) with acknowledgement-based escalation timers and exponential backoff retries

## 2. Verified Classification Results (Synthetic Datasets)
> **Disclosure:** `backend/data/urgency_dataset.csv` (180 rows) and `backend/data/urgency_holdout.csv` (48 rows, 0 training overlap) are **synthetic** EN/Tamil/Tanglish datasets used as a development baseline.

- **Training 80/20 Split (`144` train / `36` test, `train_classifier.py`):**
  - Accuracy: `0.92` (`macro avg` F1: `0.92`)
  - Confusion matrix: `[[8,1,0,0], [0,8,1,0], [0,1,8,0], [0,0,0,9]]`
- **Strictly Held-Out 48-Row Comparison (`evaluate_system.py`):**
  - `rules_only`: Accuracy `0.8333`, Macro F1 `0.8433`
  - `ml_only` (TF-IDF + Logistic Regression): Accuracy `0.8542`, Macro F1 `0.8443`
  - `hybrid_rules_ml`: Accuracy `0.8333`, Macro F1 `0.8433`
- **Simulated 7-Alert Pipeline Workload:**
  - `noise_reduction_pct`: `42.9%` (`2` suppressed + `1` held out of `7`)
  - `delivery_success_pct`: `66.7%` (`2` delivered / `2` delivered + `1` intentional all-channel failure)
  - `fallbacks_used`: `1`

## 3. Latency & Throughput (Local Single-Worker Benchmark)
- `100` concurrent `POST /alerts` requests (`10` workers against local `uvicorn` + PostgreSQL):
  - `0` errors (`100/100` HTTP `201`)
  - Total time: `6.50s` (`15.39 req/s`)
  - Latency: `p50 = 312.67 ms`, `p95 = 3587.56 ms`, `max = 3700.54 ms`
- `k6` load script is at `backend/scripts/k6_load_test.js` (`k6` CLI is not installed on this Windows machine).

## 4. Test & Quality Verification Summary
- **Backend:** `ruff check .` (0 errors), `mypy backend` (0 errors across 29 files), `pytest -v` (`39 passed`), Alembic `0001 -> 0004` applied on fresh `pgvector/pgvector:pg16`.
- **Frontend:** `oxlint` (`0 warnings, 0 errors`), `tsc --noEmit && vite build` passed, Vitest + React Testing Library passed, responsive QA verified across `1440px` and `390px` with zero horizontal overflow.

## 5. Known Limitations & Transparency
- Default delivery adapters (`Push`, `SMS`, `Email`) are **Simulated** and clearly labeled in the UI and `/channels` API; live `SMTP`, `Web Push`, and `Telegram` adapters activate only when configured.
- `docker compose up --build` for `api` and `web` is blocked in this local environment by an `x509: certificate signed by unknown authority` TLS error when pulling Docker Hub base images; PostgreSQL (`pgvector/pgvector:pg16`) and local `uvicorn` + `vite` run cleanly.
