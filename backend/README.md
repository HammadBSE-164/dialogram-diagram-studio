# Dialogram backend

## Schema (no Docker / no database required)
- `schema.sql` — PostgreSQL DDL for `users`, `refresh_tokens`, `chats`, `messages`, `documents`.
- `models.py` — matching SQLAlchemy 2.0 ORM models (schema definitions only; no connection created).
- `store.py` — implements the same tables in `backend/data/store.json` with atomic file writes, so the app runs and keeps data across restarts without a DB server. Set `STORE_PATH` to move that file (e.g. onto a durable volume/disk).

## PostgreSQL (active when DATABASE_URL is set)
- `store.py` selects `store_pg.py` (SQLAlchemy + psycopg3 using `models.py`) whenever `DATABASE_URL` is present in `backend/.env`; otherwise it falls back to `store_json.py`.
- `schema.sql` has already been applied to the local `dialogram` database; `store_pg.init_db()` also calls `Base.metadata.create_all()` on startup so tables are created if missing.
- Install the DB driver with `pip install -r backend/requirements-db.txt`.

## Environment (`backend/.env`)
```
OPENROUTER_API_KEY=...
JWT_SECRET=change-this-to-a-long-random-string
COOKIE_SECURE=false        # true when serving over HTTPS
CORS_ORIGINS=http://localhost:3000
STORE_PATH=                # optional: absolute path to store.json
```

## Identity & chat flow
1. `POST /api/auth/signup` or `/api/auth/login` sets two httpOnly cookies: `dialogram_access` (JWT, 60 min) and `dialogram_refresh` (random token, 30 days, SHA-256 hash stored in `refresh_tokens`).
2. `POST /api/auth/refresh` rotates the refresh token and issues a new JWT. `POST /api/auth/logout` revokes it.
3. Every `/api/chats*` route uses `Depends(auth.get_current_user)` — all reads/writes are scoped by the JWT `sub` (user id).
4. `POST /api/chats/messages` with `{ "chat_id": null, "content": "..." }` creates a new chat, stores the user message, calls the model with stored conversation history (plus RAG snippets if documents were ingested), stores the assistant reply and structured payload, and auto-names the chat from the model's title/summary.
5. `GET /api/chats` returns that user's chats (newest first, with auto-generated titles and summaries); `GET /api/chats/{id}` returns the stored messages.

Run locally: `uvicorn main:app --reload --port 8000` (Vite proxies `/api` to this port).
