# Slide-by-Slide Review of All Four Decks (`PS-071`)

Audit against the real repository (`main` `4d4a929`) and Step 2 measurements (`docs/DECK_FACTS.md`).

---

## 1. `PS-071_0th_Review.pptx` (14 Slides — Idea & Scope)

| Slide | Slide title | Claim on the slide | Real status | Evidence | Fix needed |
|---|---|---|---|---|---|
| 1 | Title | Student Gowsika E, Guide Mrs. M. Ramadevi, no Academic Year | Correct | User rules 5 & 6 | Keep as-is |
| 2 | Objectives | 6 objectives (classify, dedupe, quiet hours, fallback, feedback, measure) | Correct | `backend/app/service.py`, `classifier.py`, `evaluate.py` | Keep as-is |
| 3 | Abstract | Rules, ML, local LLM + RAG, self-built EN/Tamil/Tanglish dataset | Outdated | `backend/data/urgency_dataset.csv` | Clarify dataset is synthetic (180 rows) and LLM is optional (Ollama) |
| 4 | Literature Survey (1/2) | Papers 1–5 (Chen 2025, Zheng 2025, Yang 2024, Bie 2025, Tariq 2025) | Correct | Verified via web search | Keep; all 5 match published titles/venues/years |
| 5 | Literature Survey (2/2) | Papers 6–10 (Turcotte 2025, Krasitskii 2025, Wang 2024, Chen 2024, Gao 2023) | Correct | Verified via web search | Keep |
| 6 | Existing System | 5 pain points of unprioritized notifications | Correct | Project motivation | Keep as-is |
| 7 | Proposed System | 6-step flow + fallback note | Correct | `backend/app/service.py`, `classifier.py` | Keep; matches final pipeline |
| 8 | List of Modules | M1–M7 module cards | Correct | `backend/app/*`, `frontend/src/*` | Keep as-is |
| 9 | Modules Explained (1/2) | M1 mentions "optional queue absorbs traffic spikes"; M3 mentions embeddings | Outdated | `backend/app/main.py`, `dedupe.py` | Clarify M1 uses FastAPI rate-limited REST + webhooks (no external queue) |
| 10 | Modules Explained (2/2) | Tech stack footer says **"Java 17, Spring Boot"** | **Wrong** | `backend/requirements.txt`, `frontend/package.json` | Replace with **Python 3.10, FastAPI, React + TypeScript, PostgreSQL + pgvector, scikit-learn, Ollama, Docker Compose** |
| 11 | Results (Planned Evaluation) | "Planned" metrics table (accuracy, noise reduction, delivery, k6) | Correct | Review 0 framing | Keep as planned evaluation |
| 12 | Conclusion | 5 conclusion points for Review 0 | Correct | Review 0 framing | Keep as-is |
| 13 | References (1/2) | [7] says `arXiv, 2025`; [9] says `arXiv, 2024` | Outdated | ACL Anthology / arXiv | Update [7] to `Proc. NLP4DH (ACL), 2025` and [9] to `Findings of ACL, 2024` |
| 14 | References (2/2) | Refs [11]–[20] | Correct | Verified via web search | Keep as-is |

---

## 2. `PS-071_Review_1.pptx` (16 Slides — System Design & Planning)

| Slide | Slide title | Claim on the slide | Real status | Evidence | Fix needed |
|---|---|---|---|---|---|
| 1 | Title | Review 1, Gowsika E, Mrs. M. Ramadevi, no Academic Year | Correct | User rules 5 & 6 | Keep as-is |
| 2 | Abstract | Context-aware engine, EN/Tamil/Tanglish dataset | Outdated | `backend/data/urgency_dataset.csv` | Note synthetic dataset & optional Ollama |
| 3 | Problem Statement | 5 problem points | Correct | Project motivation | Keep as-is |
| 4 | Objectives | 6 objectives | Correct | `backend/app/*` | Keep as-is |
| 5 | Literature Survey (1/2) | Papers 1–5 | Correct | Verified via web search | Keep as-is |
| 6 | Literature Survey (2/2) | Papers 6–10 | Correct | Verified via web search | Keep as-is |
| 7 | Existing System & Limitations | Existing tools vs limitations | Correct | Project scope | Keep as-is |
| 8 | Proposed System | 6-step flow + LLM fallback | Correct | `backend/app/service.py` | Keep as-is |
| 9 | System Architecture | Note at bottom mentions "Optional queue (Redis or RabbitMQ)" | Outdated | `docker-compose.yml`, `backend/app/main.py` | Replace note with actual DB-backed asyncio worker (`worker_interval_seconds=15`) + FastAPI |
| 10 | Technology Stack | Lists **Java 17, Spring Boot, Maven, Spring Scheduler/Quartz, H2, LangChain4j/Spring AI, Thymeleaf/Chart.js, JUnit/Mockito** | **Wrong** | `backend/requirements.txt`, `frontend/package.json` | Replace with real stack: **Python 3.10 + FastAPI** (instead of Spring Boot for fast ML/pgvector integration), **asyncio worker**, **PostgreSQL 16 + pgvector + SQLite (tests)**, **React + TypeScript + Recharts**, **pytest + Vitest + oxlint + Docker Compose** |
| 11 | Module Description | M4 says **Spring Scheduler**, M7 says **Micrometer, Chart.js** | **Wrong** | `backend/app/main.py`, `frontend/src/components/ui/Charts.tsx` | Update M4 to **Python asyncio worker + Alembic**, M7 to **Recharts + `/metrics` API** |
| 12 | Data Design & Flowchart | `alerts` shows `language`, `created_at`; `users` shows `id`, `preferred_channels`; `feedback` missing `predicted_urgency` | **Wrong** | `backend/app/db.py` | Update tables to real columns: `users(user_id, email, quiet_start, quiet_end, digest_enabled, phone_number, fcm_token)`, `alerts(id, user_id, source, text, urgency, status, received_at, embedding)`, `delivery_attempts(id, alert_id, channel, status, error, attempted_at)`, `alert_feedback(id, alert_id, user_id, predicted_urgency, corrected_urgency, embedding)` |
| 13 | Development Plan | 6-phase plan | Outdated | `docs/PROGRESS.md` | Keep 6-phase plan aligned with actual FastAPI + React + pgvector + evaluation build |
| 14 | References (1/2) | Refs [7], [9] venues | Outdated | ACL Anthology | Update [7] & [9] venues |
| 15 | References (2/2) | Refs [11]–[20] | Correct | Verified | Keep as-is |
| 16 | Thank You | Closing slide | Correct | — | Keep as-is |

---

## 3. `PS-071_Review_2.pptx` (16 Slides — Implementation & Progress)

| Slide | Slide title | Claim on the slide | Real status | Evidence | Fix needed |
|---|---|---|---|---|---|
| 1 | Title | Review 2, Gowsika E, Mrs. M. Ramadevi, no Academic Year | Correct | User rules 5 & 6 | Keep as-is |
| 2 | Project Overview | 5 overview cards | Outdated | `backend/data/urgency_dataset.csv` | Clarify synthetic dataset & optional Ollama |
| 3 | Finalized System Architecture | Bottom note mentions Redis/RabbitMQ | Outdated | `backend/app/main.py` | Update note to PostgreSQL-backed asyncio worker |
| 4 | Technologies Implemented | Says **SQLite, Word-count cosine, Simulated only, 17 pytest tests, scikit-learn/Ollama/pgvector/Docker = Planned** | **Outdated** | `backend/app/*`, `frontend/*`, `pytest` (`44 passed`) | Update to real implemented stack: **FastAPI 0.162, PostgreSQL 16 + pgvector + Alembic, React + TypeScript + Recharts, scikit-learn TF-IDF+LR, pgvector embeddings + RAG, Escalation/Digest/FCM/Twilio/SMTP adapters, Fernet encryption, 44 pytest + 5 Vitest tests** |
| 5 | Module 1: Alert Ingestion & Rule Classifier | Says "prototype, SQLite, Python 3.12" | **Outdated** | `backend/app/main.py`, `classifier.py`, `db.py` | Update to Python 3.10, PostgreSQL + JWT/API-key ingestion, custom user rules + EN/Tamil/Tanglish + ML/Ollama |
| 6 | Module 2: Duplicate Detection & Quiet Hours | Says "pgvector and daily digest planned" | **Outdated** | `backend/app/dedupe.py`, `embeddings.py`, `service.py` | Update: SHA-256 + pgvector (`>= 0.86`) + lexical (`>= 0.75`) + quiet hours + daily digest **Implemented** |
| 7 | Module 3: Routing & Fallback Delivery | Says "escalation and real FCM/SMTP pending" | **Outdated** | `backend/app/router.py`, `channels.py`, `service.py` | Update: **Simulated default + optional FCM, Web Push, Twilio SMS, Telegram, SMTP + ack timers & backoff Implemented** |
| 8 | Remaining Modules & Progress | Shows M4/M5/M6 as "Not started" | **Outdated** | `docs/PROGRESS.md` | Mark M1–M6 **Done** (note Android APK build & k6 CLI run remain external/future) |
| 9 | Screenshots (Results) 1/2 | Old terminal mockups (`demo.py`) | **Outdated** | `docs/screenshots/final/` | Replace with real 1440×900 app screenshots (Send Alert + Overview) + 1-line captions |
| 10 | Screenshots (Results) 2/2 | Old terminal mockups (`demo.py`) | **Outdated** | `docs/screenshots/final/` | Replace with real 1440×900 app screenshots (Alerts + Delivery Log) + 1-line captions |
| 11 | Initial Testing & Test Cases | Says **17 passed (pytest)**, TC1–TC7 | **Outdated** | `backend/tests/*` (`44 passed`) | Update to real tests from `test_api.py`, `test_auth.py`, `test_embeddings_rag.py`, `test_phase6_escalation.py`, `test_phase9_integrations.py` (**44 passed**) |
| 12 | Challenges Faced & Solutions | Says embeddings not built, SQLite prototype | **Outdated** | `git log` (`6435750`, `eb19676`, `07102b6`, `docs/EVALUATION.md`) | Update to real challenges from git history: Alembic `VARCHAR(32)` revision limit, legacy `user_api_keys` schema alignment, quiet-hours test determinism, ML vs Rules false-positive balance, offline embedding fallback |
| 13 | Work Completed & Next Steps | Lists "17 tests" and "build ML/LLM/dashboard" as Next Steps | **Outdated** | `docs/PROGRESS.md` | Update Work Completed to 44 pytest + 5 Vitest + full stack; Next Steps: Docker/k6 load test on target host & native Android APK build |
| 14 | References (1/2) | Refs [7], [9] venues | Outdated | ACL Anthology | Update [7] & [9] venues |
| 15 | References (2/2) | Refs [11]–[20] | Correct | Verified | Keep as-is |
| 16 | Thank You | Closing slide | Correct | — | Keep as-is |

---

## 4. `PS-071_Review_3.pptx` (14 Slides — Final Implementation & Results)

| Slide | Slide title | Claim on the slide | Real status | Evidence | Fix needed |
|---|---|---|---|---|---|
| 1 | Title | Review 3, Gowsika E, Mrs. M. Ramadevi, no Academic Year | Correct | User rules 5 & 6 | Keep as-is |
| 2 | Abstract | Says "42.1%, 92.9% vs 73.7%, ML/LLM/RAG remain future work" | **Wrong / Outdated** | `backend/evaluate.py`, `evaluate_system.py` | Update with real Step 2 numbers: **85.4% ML / 83.3% Hybrid (48-row synthetic holdout)**, **42.1% noise reduction**, **90.9% delivery success vs 76.3% Push-only** on 38-alert stream |
| 3 | Objectives and Status | Marks "Learn from user feedback" as **Not yet / Future work** | **Wrong** | `backend/app/db.py`, `classifier.py`, `Frontend FeedbackPage` | Mark all 6 objectives **Achieved** (with honest note on synthetic dataset & simulated default channels) |
| 4 | System Architecture | Says **SQLite** and **HTML/CSS/JS**, "ML/LLM/RAG planned" | **Wrong** | `backend/app/db.py`, `frontend/` | Update to **PostgreSQL 16 + pgvector**, **React + TypeScript + Recharts**, **Rules + ML + RAG + optional Ollama**, **Simulated + FCM/Twilio/SMTP** |
| 5 | Modules Implemented | Marks ML/LLM/RAG & Feedback as **Future work** | **Wrong** | `backend/app/*` | Mark all 7 modules **Done** (note optional Ollama & optional live provider keys) |
| 6 | Implementation (1/2) | Old prototype screenshots | **Outdated** | `docs/screenshots/final/` | Replace with real 1440×900 **Landing** + **Overview Dashboard** screenshots + 1-line captions |
| 7 | Implementation (2/2) | Old prototype screenshots | **Outdated** | `docs/screenshots/final/` | Replace with real 1440×900 **Alerts** + **Delivery Log** screenshots + 1-line captions |
| 8 | Testing and Test Cases | Says **21 passed (pytest)** | **Outdated** | `pytest -v` (`44 passed`), `vitest` (`5 passed`) | Update to **44 passed (pytest) + 5 passed (Vitest) + oxlint/mypy** with real test cases |
| 9 | Results and Performance | Old SQLite numbers (`92.9%`, `8 fallbacks`, `4.7 ms`, `210.8 alerts/s`, `18 of 38 need ML`) | **Outdated** | `backend/evaluate.py`, `evaluate_system.py` | Update cards & table to real Step 2 numbers: **38 alerts**, **42.1% noise**, **90.9% delivery**, **7 fallbacks**, **239.7 ms avg / 257.4 ms p95**, **4.2 alerts/s**, plus **85.4% ML / 83.3% Hybrid (synthetic holdout)** |
| 10 | Comparison with Existing System | Chart & table use old `92.9` vs `73.7` | **Outdated** | `backend/evaluate.py` | Update chart data & caption to **42.1% noise reduction**, **90.9% vs 76.3% delivery success** (same 38-alert stream) |
| 11 | Conclusion and Future Work | Says "21 tests" and lists ML/LLM/RAG/Docker as Future Work | **Outdated** | `docs/DECK_FACTS.md` | Update Conclusion to **44 pytest + 5 Vitest**, **85.4% ML / 83.3% Hybrid (synthetic)**, **90.9% vs 76.3%**; Future Work: native-speaker corpus validation, compiled Android APK release, k6 production load test |
| 12 | References (1/2) | Refs [7], [9] venues | Outdated | ACL Anthology | Update [7] & [9] venues |
| 13 | References (2/2) | Refs [11]–[20] | Correct | Verified | Keep as-is |
| 14 | Thank You | Closing slide | Correct | — | Keep as-is |
