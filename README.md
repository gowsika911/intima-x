# Intima-X — Smart Notification & Priority Alert Routing System

Intima-X (PS-071) is a notification orchestration platform designed to reduce notification fatigue. It classifies incoming alerts by urgency, suppresses duplicates, respects quiet hours, and routes delivery through a fallback chain so important alerts are less likely to be missed.

## Product goals

- Classify alerts as critical, high, normal, or low.
- Support English, Tamil, and Tanglish alert content.
- Reduce duplicate and low-value notifications.
- Hold non-critical alerts during user-configured quiet hours.
- Route through Push, then SMS, then Email, recording every delivery attempt.
- Provide account-scoped alert history, metrics, feedback, and delivery preferences as the platform evolves.

## Current implementation

The repository is being upgraded in phases. The existing FastAPI prototype currently includes:

- FastAPI endpoints for alert ingestion, alert retrieval, delivery attempts, quiet-hour configuration/release, health, and aggregate metrics.
- SQLite persistence using direct `sqlite3` access.
- Keyword-rule urgency classification.
- Exact fingerprint and word-frequency cosine near-duplicate detection.
- Quiet-hour holding and manual release.
- Simulated Push, SMS, and Email adapters with fallback and attempt logging.
- A pytest suite containing 17 test functions.

The current React/Vite frontend is still a starter template. The original browser-only prototype is retained under `demo/`. The root documentation will be kept aligned with the active implementation as phases are completed.

**Delivery transparency:** all current delivery channels are simulated. No real SMS, email, or push notification is sent by the current prototype.

## Target technology

| Layer | Planned technology |
|---|---|
| Frontend | React 18, Vite, TypeScript, React Router, plain CSS design tokens, Recharts |
| Frontend quality | Vitest, React Testing Library, Playwright |
| API | Python 3.12, FastAPI, Pydantic v2, httpx |
| Persistence | PostgreSQL, SQLAlchemy 2.0, Alembic, pgvector |
| Authentication | JWT access tokens and Argon2/bcrypt password hashing |
| Scheduling | APScheduler |
| ML | scikit-learn TF-IDF + Logistic Regression, joblib |
| Local language model | Ollama with safe rule/ML fallback |
| Retrieval | Multilingual embeddings and pgvector |
| Delivery | Simulated adapter, SMTP, Web Push/FCM, Telegram |
| Operations | Docker Compose, Ruff, mypy, GitHub Actions, k6 |

These are target choices, not claims that every dependency or feature is already implemented.

## Repository layout

```text
intima-x/
├── backend/       # FastAPI service, pipeline and pytest suite
├── frontend/      # React/Vite application (migration to TypeScript planned)
├── demo/          # Preserved browser-only prototype
├── docs/          # Architecture, progress and review documentation
├── docker/        # Container infrastructure documentation and configuration
├── .env.example   # Safe local configuration template
└── pyproject.toml # Python test and quality-tool configuration
```

## Run the current backend prototype

Windows PowerShell:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Open the API documentation at http://127.0.0.1:8000/docs.

For Command Prompt, activate with:

```bat
.venv\Scripts\activate.bat
```

The current backend uses SQLite and creates its database at the configured `DB_PATH` (default: `alerts.db`). Do not commit runtime database files.

## Run backend tests

From the repository root:

```powershell
py -3.12 -m pip install -r backend/requirements.txt
py -3.12 -m pytest
```

The root `pyproject.toml` configures pytest to discover tests under `backend/tests` and adds `backend` to the Python import path.

## Run the current frontend starter

```powershell
cd frontend
npm ci
npm run dev
```

The frontend is not yet the completed Intima-X product UI. React 18, TypeScript, routing, product screens, and frontend tests are scheduled for later phases.

## Configuration and secrets

Copy `.env.example` to `.env` for local configuration when needed. Never commit `.env`, credentials, tokens, database files, virtual environments, `node_modules`, or build output. The Phase 0 backend still uses its existing SQLite configuration; PostgreSQL and authentication configuration become active during Phase 1.

## Development roadmap

See [docs/PROGRESS.md](docs/PROGRESS.md) for verified implementation status and the phase-by-phase roadmap. Work is delivered one phase at a time, with tests and Git verification recorded before moving to the next phase.

## Evaluation results

The project context includes an earlier 38-alert evaluation reporting 42.1% noise reduction, 92.9% delivery success versus 73.7% for a Push-only baseline, and eight fallbacks. These are historical reported results, not metrics freshly reproduced by this repository audit. A reproducible evaluation script and documented methodology are planned for the evaluation work.

## License

No license has been declared for this repository. All rights remain with the repository owner unless a license is added.
