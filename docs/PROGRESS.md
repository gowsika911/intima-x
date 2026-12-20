# Intima-X Development Progress

Last updated: 2026-12-20

## Current baseline

- Repository default branch: `main`.
- Backend: FastAPI with direct SQLite access, rule-based urgency classification,
  exact/word-frequency near-duplicate detection, quiet-hours holding/release,
  simulated Push/SMS/Email fallback, delivery attempts, and aggregate metrics.
- Backend tests present: 17 test functions across `test_api.py` and `test_units.py`.
- Frontend: React 19 + Vite JavaScript starter; no product screens or frontend tests.
- Legacy browser prototype: static HTML/CSS/JavaScript in `demo/`.
- No authentication, SQLAlchemy, Alembic, PostgreSQL, ML, Ollama, RAG, feedback,
  escalation, real delivery adapters, Docker Compose, or CI workflow verified in
  the repository baseline.

## Phase status

| Phase | Status | Evidence / notes |
|---|---|---|
| 0 - Repository foundation | In progress | Audit completed; repository structure and project documentation being standardized. |
| 1 - Backend foundation | Not started | SQLAlchemy, Alembic, PostgreSQL, JWT and account isolation pending. |
| 2 - React application foundation | Not started | React 18, TypeScript, routing and authentication screens pending. |
| 3 - Dashboard | Not started | Dashboard, alert list, delivery log and settings pending. |
| 4 - ML classifier | Not started | Labelled multilingual dataset and model evaluation pending. |
| 5 - LLM and RAG | Not started | Ollama, embeddings, retrieval and feedback pending. |
| 6 - Delivery and escalation | Not started | Acknowledgements, digest, retries and real adapters pending. |
| 7 - Evaluation and hardening | Not started | Security review, load tests, Docker Compose and CI pending. |
| 8 - Final QA and documentation | Not started | Accessibility, responsive QA, screenshots and review materials pending. |

## Verification policy

Only record a test, build, container, or deployment as passing after it has been
executed in an environment where its result can be observed. Repository source
inspection alone is not test execution.
