# PS-071 Smart Notification & Priority Alert Routing (Phase 1 prototype)

Core engine: ingest, rule classifier (English/Tamil/Tanglish), exact + near-duplicate
suppression, quiet hours, Push -> SMS -> Email fallback (simulated), delivery log, metrics.

## Setup
    python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
    pip install -r requirements.txt

## Run tests
    python -m pytest -q

## Run the server
    uvicorn app.main:app --reload
    Open http://127.0.0.1:8000/docs for the interactive API page.

## Run the demo (server must be running)
    python demo.py

## Endpoints
POST /alerts | GET /alerts/{id} | GET /alerts/{id}/attempts
PUT /users/{id}/quiet-hours | POST /users/{id}/release | GET /metrics | GET /health
