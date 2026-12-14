# TaskHub Backend API

Node.js (Express) REST API for TaskHub backed by PostgreSQL.

## Prerequisites
- Node.js 20+
- Docker & Docker Compose

## Local Setup
1. Copy `.env.example` to `.env` and adjust values if needed.
2. Run `docker compose up --build` to start PostgreSQL and the API.

## Environment Variables
| Variable | Description | Example |
|---|---|---|
| `PORT` | Port the Express server listens on | `3000` |
| `DB_HOST` | PostgreSQL hostname | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | PostgreSQL username | `taskhub` |
| `DB_PASSWORD` | PostgreSQL password | `change_me_locally` |
| `DB_NAME` | PostgreSQL database name | `taskhub` |
| `ALLOWED_ORIGINS` | Comma-separated allowed CORS origins | `http://localhost:5173` |
