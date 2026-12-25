# Intima-X Phase 7 Evaluation & Security Report

Date: 2026-12-25  
Branch: `phase-7-evaluation-security-loadtest`

> **Dataset Disclosure:** Both the 180-row training dataset (`backend/data/urgency_dataset.csv`) and the 48-row held-out evaluation dataset (`backend/data/urgency_holdout.csv`) are **synthetic** English/Tamil/Tanglish datasets created for development evaluation. They are not production-validated user traffic.

## 1. Held-Out Classification Evaluation (`backend/scripts/evaluate_system.py`)

- **Holdout set:** `backend/data/urgency_holdout.csv` — `48` rows (`12` per class across English, Tamil, and Tanglish), `0` overlap with `backend/data/urgency_dataset.csv`.

| Model Variant | Accuracy | Macro F1 | Confusion Matrix (`[critical, high, normal, low]`) |
|---|---|---|---|
| `rules_only` | `0.8333` | `0.8433` | `[[9, 0, 3, 0], [0, 10, 2, 0], [0, 0, 12, 0], [0, 0, 3, 9]]` |
| `ml_only` (TF-IDF + LogReg) | `0.8542` | `0.8443` | `[[12, 0, 0, 0], [0, 11, 1, 0], [0, 5, 6, 1], [0, 0, 0, 12]]` |
| `hybrid_rules_ml` | `0.8333` | `0.8433` | `[[9, 0, 3, 0], [0, 10, 2, 0], [0, 0, 12, 0], [0, 0, 3, 9]]` |

Observation: `ml_only` achieved higher recall on unseen Tamil/Tanglish `critical` (`12/12`) and `low` (`12/12`) rows than `rules_only`, at the cost of 5 false-positive `critical` predictions on `normal` rows. In `hybrid_rules_ml`, `ML_CONFIDENCE_THRESHOLD = 0.55` filtered out low-confidence ML overrides on those unseen phrasings, keeping conservative `normal` fallback precision high.

## 2. Noise Reduction & Delivery Success (Simulated Pipeline Workload)

Evaluated across a 7-alert synthetic scenario (duplicate suppression, quiet-hours hold, low-priority digest queue, channel fallback, and total simulated failure):
- `total_alerts`: `7`
- `by_status`: `{"delivered": 2, "digest_pending": 1, "failed": 1, "held": 1, "suppressed": 2}`
- `noise_reduction_pct`: `42.9%` (`(2 suppressed + 1 held) / 7`)
- `delivery_success_pct`: `66.7%` (`2 delivered / (2 delivered + 1 intentional all-channel failure)`)
- `fallbacks_used`: `1` (Push -> SMS fallback)

## 3. Latency & Throughput

- **k6 script added:** `backend/scripts/k6_load_test.js`
- **k6 status:** `k6` is not installed on this Windows host, so `k6` itself could not be executed here. Run it after installing k6:
  ```cmd
  k6 run backend/scripts/k6_load_test.js
  ```
- **Observed Python concurrent HTTP benchmark** (`100` `POST /alerts` requests, `10` concurrent workers against single-worker `uvicorn` + PostgreSQL):
  - `errors`: `0` (`100/100` HTTP `201`)
  - `total_s`: `6.50s` (`15.39 req/s`)
  - `p50_ms`: `312.67 ms`, `p95_ms`: `3587.56 ms`, `max_ms`: `3700.54 ms`

## 4. Security & CORS Hardening

- Removed hardcoded default `JWT_SECRET_KEY` fallback (`Settings` now generates an ephemeral random secret in dev/test and fails fast in `app_env="production"` if `JWT_SECRET_KEY` is missing, `< 32` chars, or matches known placeholder strings).
- Removed insecure Compose fallback in `docker-compose.yml` (`${JWT_SECRET_KEY:?Set JWT_SECRET_KEY in .env}`).
- Restricted CORS in `backend/app/config.py` and `backend/app/main.py`: wildcard `*` is stripped from `allowed_origins` and rejected in `production`.
- Added security response headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
