# Intima-X — Smart Notification & Priority Alert Routing System

Intima-X is a notification orchestration platform designed to reduce notification fatigue. It classifies incoming alerts by urgency, suppresses duplicates, respects quiet hours, and routes delivery through a fallback chain so important alerts are less likely to be missed.

## Product goals

- Classify alerts as critical, high, normal, or low.
- Evolve toward English, Tamil, and Tanglish alert understanding.
- Reduce duplicate and low-value notifications.
- Hold non-critical alerts during user-configured quiet hours.
- Route through Push, then SMS, then Email, recording every delivery attempt.
- Provide account-scoped alert history, metrics, delivery logs, and preferences.

## Current implementation

### Backend
- FastAPI with SQLAlchemy 2 and PostgreSQL persistence.
- Alembic migrations and Docker Compose PostgreSQL/pgvector service.
- JWT authentication and Argon2 password hashing.
- Account-scoped alert creation, alert history, delivery history, metrics, and quiet-hours settings.
- API-key-protected external ingestion endpoint and rate limiting.
- Rule-based urgency classification, duplicate detection, quiet-hour holding/release, and simulated Push/SMS/Email fallback.

### Frontend
- React 19, TypeScript, Vite, and React Router.
- Responsive landing page with a custom dimensional notification-bell illustration and subtle motion.
- Login and signup connected to the backend.
- Protected dashboard workspace with overview metrics, recent alerts, urgency filters, alert composer, delivery log, and quiet-hours/account settings.

**Delivery transparency:** all current delivery channels are simulated. No real SMS, email, or push notification is sent by the current implementation. ML classification, Ollama, RAG, feedback learning, escalation, real provider adapters, and CI are future phases.

## Repository layout

```text
intima-x/
├── backend/       # FastAPI service, persistence, pipeline and pytest suite
├── frontend/      # React + TypeScript + Vite application
├── demo/          # Preserved browser-only prototype
├── docs/          # Architecture, progress and review documentation
├── docker/        # Container infrastructure documentation
├── docker-compose.yml
├── .env.example
└── pyproject.toml
```

## Local development

### 1. Configure environment

Copy `.env.example` to `.env` and replace the development JWT secret and ingestion API key with random local values. Keep `.env` private and never commit it.

### 2. Start PostgreSQL

From the repository root:

```bash
docker compose up -d db
```

### 3. Install backend dependencies and migrate

Use Python 3.12 or a compatible newer Python version:

```bash
py -3.13 -m pip install -r backend/requirements.txt
py -3.13 -m alembic upgrade head
```

### 4. Start the API

From the repository root:

```bash
py -3.13 -m uvicorn app.main:app --app-dir backend --reload
```

The API documentation is available at http://127.0.0.1:8000/docs.

### 5. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

The Vite development server normally runs at http://localhost:5173. The frontend API base URL defaults to `http://localhost:8000`; override it with `VITE_API_BASE_URL` in a local frontend environment file if needed.

## Verification

From the repository root:

```bash
py -3.13 -m pytest -v
```

From `frontend/`:

```bash
npm run lint
npm run build
```

A successful build or test result should only be recorded after it has been run locally or in CI and observed.

## Development roadmap

See [docs/PROGRESS.md](docs/PROGRESS.md) for the phase-by-phase implementation and verification status. Work is delivered in reviewable phases; future ML, LLM/RAG, delivery integrations, hardening, and final QA are not claimed as complete.

## License

No license has been declared for this repository. All rights remain with the repository owner unless a license is added.
