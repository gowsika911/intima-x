# Docker infrastructure

The root docker-compose.yml starts PostgreSQL 16 with pgvector support.

Run `docker compose up -d db` from the repository root. Configure DATABASE_URL and POSTGRES_PASSWORD in a local .env file before shared use. The compose fallback password is for local development only.
