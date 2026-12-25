# Intima-X — Smart Notification & Priority Alert Routing System

Intima-X is a notification orchestration platform designed to reduce notification fatigue. It classifies alerts by urgency, suppresses duplicates, respects quiet hours, and routes delivery through a fallback chain.

## Current capabilities

### Backend
- FastAPI, SQLAlchemy 2, PostgreSQL, Alembic and JWT/Argon2 authentication.
- Account-scoped alert creation, history, metrics, delivery attempts and quiet-hours settings.
- Rule-first urgency classification, optional multilingual TF-IDF/Logistic Regression model, and optional local Ollama fallback.
- English, Tamil and Tanglish synthetic starter examples; this dataset is a development baseline, not production validation.
- Duplicate suppression, quiet-hour holding/release and simulated Push → SMS → Email fallback.
- Alert acknowledgement, manual retry for failed alerts, and user priority-feedback capture.
- Feedback examples are retrieved lexically and supplied as optional context to Ollama; this is not vector/pgvector RAG.

### Frontend
- React, TypeScript, Vite, React Router, `lucide-react`, `motion`, GSAP ScrollTrigger, and Recharts.
- Sky-blue glassmorphism design system (`src/styles/tokens.css`, `src/components/ui/`), interactive Landing simulator, split Login/Create Account, and 6-view Workspace (`Overview`, `Send alert`, `Alerts`, `Delivery log`, `Feedback`, `Settings`).

## Screenshots

| Landing (`1440px`) | Overview (`1440px`) |
|---|---|
| ![Landing](docs/screenshots/after/landing-1440.png) | ![Overview](docs/screenshots/after/app-overview-1440.png) |

| Send Alert (`1440px`) | Alerts (`1440px`) |
|---|---|
| ![Send Alert](docs/screenshots/after/app-send-1440.png) | ![Alerts](docs/screenshots/after/app-alerts-1440.png) |

| Delivery Log (`1440px`) | Mobile Landing (`390px`) |
|---|---|
| ![Delivery Log](docs/screenshots/after/app-deliveries-1440.png) | ![Mobile Landing](docs/screenshots/after/landing-390.png) |

### Delivery transparency
Delivery adapters use a single `ChannelAdapter` interface with **Simulated** as the default for Push, SMS, and Email. Optional live providers (**SMTP**, **Web Push**, and **Telegram**) can be enabled via environment variables (`SMTP_HOST`, `WEBPUSH_ENDPOINT`, `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`). Both the `/channels` API and the UI clearly label whether each channel is `Simulated` or `Live`. No external message is sent unless a live provider is explicitly configured.

## Local development (Windows)

1. Copy .env.example to .env and replace the local secrets.
2. Start PostgreSQL:
~~~cmd
docker compose up -d db
~~~
3. Install dependencies and migrate:
~~~cmd
py -3.13 -m pip install -r backend/requirements.txt
py -3.13 -m alembic upgrade head
~~~
4. Start the API from the repository root:
~~~cmd
py -3.13 -m uvicorn app.main:app --app-dir backend --reload
~~~
5. In another terminal:
~~~cmd
cd frontend
npm ci
npm run dev
~~~

API docs: http://127.0.0.1:8000/docs  
Frontend: http://localhost:5173

## Full-stack Docker

Copy .env.example to .env, set strong local secrets, then run:
~~~cmd
docker compose up --build
~~~
Open http://localhost:8080. API docs remain at http://localhost:8000/docs. The API container applies Alembic migrations before starting. For local Ollama from Docker Desktop, use host.docker.internal and set OLLAMA_MODEL to a model already pulled locally.

## Train the optional ML model

~~~cmd
py -3.13 -m pip install -r backend/requirements.txt
py -3.13 backend/scripts/train_classifier.py
~~~
Generated model/report artifacts are ignored by Git. Restart the API after training so its cached model loader can load the artifact.

## Verification

From the repository root:
~~~cmd
py -3.13 -m pytest -v
~~~
From frontend/:
~~~cmd
npm ci
npm run lint
npm run build
~~~
GitHub Actions runs backend Ruff + pytest and frontend lint + production build on pushes and pull requests.

## Production checklist

- Replace all example secrets; use a managed secret store in production.
- Set exact allowed CORS origins and enforce HTTPS behind a trusted reverse proxy.
- Use managed PostgreSQL with backups and least-privilege credentials.
- Configure real delivery adapters only after adding verified provider implementations and credentials.
- Review the synthetic Tamil/Tanglish corpus with native speakers and test on a separate consented holdout set.
- Add vector embeddings/pgvector RAG, scheduled escalation/digest workflows, real provider delivery, load testing and screenshot-based accessibility/mobile QA before production deployment.

## Project status

See docs/PROGRESS.md. This repository is a student project / development build and is not a production notification service.

## License

No license has been declared. All rights remain with the repository owner unless a license is added.
