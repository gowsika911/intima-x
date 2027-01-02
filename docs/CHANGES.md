# PowerPoint Deck Changes (`PS-071`)

All four decks were updated from the older Python/SQLite/Spring-Boot prototype slides to match the verified `main` repository (`4d4a929`) and Step 2 measurements (`docs/DECK_FACTS.md`, `docs/DECK_REVIEW.md`).

## Output Files
- `PS-071_0th_Review_v2.pptx` (14 slides)
- `PS-071_Review_1_v2.pptx` (16 slides)
- `PS-071_Review_2_v2.pptx` (16 slides)
- `PS-071_Review_3_v2.pptx` (14 slides)

---

## 1. `PS-071_0th_Review_v2.pptx`
- **Slide 3 (Abstract):** Clarified that evaluation uses a 180-row synthetic training set, 48-row synthetic holdout set, and optional local Ollama.
- **Slide 9 (Modules Explained 1/2):** Updated M1 description from "optional queue absorbs traffic spikes" to FastAPI REST API + scoped webhooks with rate limiting and PostgreSQL storage.
- **Slide 10 (Modules Explained 2/2):** Replaced `Java 17, Spring Boot` tech stack footer with `Python 3.10, FastAPI, React + TypeScript, PostgreSQL 16 + pgvector, scikit-learn, optional Ollama, FCM / Twilio / SMTP, Docker Compose`.
- **Slide 13 (References 1/2):** Updated Ref [7] venue to `Proc. NLP4DH (ACL), 2025` and Ref [9] venue to `Findings of ACL, 2024`.

## 2. `PS-071_Review_1_v2.pptx`
- **Slide 2 (Abstract):** Clarified synthetic datasets (`180 train / 48 holdout`).
- **Slide 9 (System Architecture):** Replaced Redis/RabbitMQ note with FastAPI synchronous ingestion + PostgreSQL-backed `asyncio` worker loop (`15s` interval).
- **Slide 10 (Technology Stack):** Replaced Java/Spring Boot/Thymeleaf/H2/Chart.js/JUnit with the real stack (`Python 3.10 + FastAPI 0.162`, `Asyncio worker + Alembic`, `PostgreSQL 16 + pgvector`, `Simulated / FCM / Twilio / Telegram / SMTP`, `Ollama + multilingual-e5-small`, `scikit-learn TF-IDF + LR`, `React 19 + TypeScript + Recharts`, `Docker Compose + pytest + Vitest + oxlint`).
- **Slide 11 (Module Description):** Replaced Spring Scheduler / Micrometer / Chart.js with FastAPI, Pydantic, SlowAPI, SHA-256 keys, pgvector, asyncio worker, and Recharts.
- **Slide 12 (Data Design & Flowchart):** Updated `alerts`, `users`, `delivery_attempts`, and `alert_feedback` table boxes to match `backend/app/db.py` columns.
- **Slide 14 (References 1/2):** Updated Ref [7] & Ref [9] venues.

## 3. `PS-071_Review_2_v2.pptx`
- **Slide 2 (Project Overview):** Clarified synthetic `180-train / 48-holdout` datasets.
- **Slide 3 (Finalized System Architecture):** Replaced Redis/RabbitMQ note with `asyncio` worker loop.
- **Slide 4 (Technologies Implemented):** Updated from `SQLite / 17 tests / Planned` to real implemented stack (`FastAPI 0.162`, `PostgreSQL 16 + pgvector`, `Rules + TF-IDF+LR + Ollama`, `SHA-256 + pgvector + cosine`, `Simulated / FCM / Twilio / SMTP`, `React 19 + TS + Recharts`, `44 pytest + 5 Vitest`). Noted Android APK compilation as future.
- **Slides 5–7 (Modules 1–3):** Updated technologies and status from "prototype / pending" to implemented PostgreSQL, pgvector, daily digest, escalation timers, backoff, FCM/Twilio/SMTP adapters.
- **Slide 8 (Remaining Modules & Progress):** Updated M1–M6 from "Not started / pending" to `Done` (with `APK future` noted on M6).
- **Slides 9–10 (Screenshots):** Replaced old prototype terminal screenshots with real 1440×900 app captures (`docs/screenshots/final/send-alert.png`, `overview.png`, `alerts.png`, `deliveries.png`) and 1-line captions.
- **Slide 11 (Initial Testing & Test Cases):** Updated from `17 passed` to real test cases (`44 passed pytest + 5 passed Vitest + ruff + mypy + oxlint`).
- **Slide 12 (Challenges Faced & Solutions):** Replaced prototype challenges with real repository challenges from `git log` (Alembic `VARCHAR(32)` revision limit, legacy `user_api_keys` schema alignment, quiet-hours test determinism, offline embedding fallback, ML confidence threshold `0.55`, host Docker/Android SDK absence).
- **Slide 13 (Work Completed & Next Steps):** Updated completed items and realistic next steps (native-speaker corpus review, Android APK build, k6 container load test, live provider credentials).
- **Slide 14 (References 1/2):** Updated Ref [7] & Ref [9] venues.

## 4. `PS-071_Review_3_v2.pptx`
- **Slide 2 (Abstract):** Updated to real Step 2 metrics: `85.4%` ML / `83.3%` Hybrid on 48-row synthetic holdout; `42.1%` noise reduction and `90.9%` delivery success vs `76.3%` Push-only on 38-alert stream.
- **Slide 3 (Objectives and Status):** Marked all 6 objectives `Achieved` with measured evidence.
- **Slide 4 (System Architecture):** Updated Storage to `PostgreSQL 16 + pgvector`, UI to `React + TypeScript + Recharts`, Intelligence to `Rules, ML, RAG, dedupe`, Delivery to `Push, SMS, Email (sim / live)`.
- **Slide 5 (Modules Implemented):** Marked all 7 modules `Done` (with `(sim default)` and `(APK future)` clearly noted).
- **Slides 6–7 (Implementation 1/2 & 2/2):** Replaced old prototype screenshots with real 1440×900 captures (`landing.png`, `overview.png`, `alerts.png`, `deliveries.png`) and 1-line captions.
- **Slide 8 (Testing and Test Cases):** Updated from `21 passed` to `44 passed (pytest), 5 passed (Vitest), ruff & mypy clean`.
- **Slide 9 (Results and Performance):** Updated cards (`38`, `42.1%`, `90.9%`, `7` fallbacks) and table (`239.7 ms avg`, `257.4 ms p95`, `4.2 alerts/s`, `85.4% ML / 83.3% Hybrid`, `92.0%` on 36-row train split).
- **Slide 10 (Comparison with Existing System):** Updated bar chart data (`0.0%` vs `42.1%` noise reduction; `76.3%` vs `90.9%` delivery success) and comparison table.
- **Slide 11 (Conclusion and Future Work):** Updated summary numbers and future work items.
- **Slide 12 (References 1/2):** Updated Ref [7] & Ref [9] venues.
