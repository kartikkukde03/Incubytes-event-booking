# AI Assistance & Prompt Log

This file records AI assistance used during the Event Ticket Booking System assessment for transparency and commit attribution.

## Attribution Convention

When committing AI-assisted changes, include a `Co-authored-by:` trailer in the commit message:

```text
<type>: <short summary of change>

<optional details on TDD phase or design choice>

Co-authored-by: Antigravity (Gemini 4 Hydrogen) <noreply@antigravity.local>
```

---

## Session Log

### Entry 1 — Repository Inspection & Baseline Setup (2026-12-11)
- **Prompt Summary**:
  1. Inspect the existing project structure without modifying files, explain what is present, and suggest the next step.
  2. Start with Step 1 (repository baseline and transparent AI usage tracking).
- **AI Assistance**:
  - Inspected `backend/`, `frontend/`, `prompts/`, and git status.
  - Created `.gitignore` to exclude Python virtual environments (`venv/`), cache/test artifacts, SQLite database files, environment files, and future frontend build/dependency folders.
  - Created `prompts/ai-usage-log.md` with a commit attribution template and initial session record.
- **Files Created**:
  - `.gitignore`
  - `prompts/ai-usage-log.md`
- **Verification**:
  - Checked `git status` to confirm `backend/venv/` is ignored and only intended files are untracked.

---

### Entry 2 — Health Check Endpoint & TDD Planning (2026-12-11)
- **Prompt Summary**:
  1. Write a failing TDD test for `GET /health` returning `200` and `{"status": "healthy"}` before implementing the endpoint.
  2. Review the assessment PDF requirements and produce an incremental TDD plan.
- **AI Assistance**:
  - Wrote the Red-phase test in `backend/tests/test_main.py` using FastAPI `TestClient` and ran `pytest` to confirm failure (`ImportError` while `app/main.py` was empty).
  - User implemented `GET /health` in `backend/app/main.py` (`aaa61d7`).
  - Reviewed the assessment PDF and outlined Milestones 0–6 (Database, Auth, Events, Bookings, Frontend, Deliverables).
- **Verification**:
  - `pytest -v`: `1 passed`.

---

### Entry 3 — PostgreSQL (Supabase) Database Setup (2026-12-11)
- **Prompt Summary**:
  - Set up the database connection using PostgreSQL via Supabase, following TDD.
- **AI Assistance**:
  - Wrote Red-phase tests in `backend/tests/test_database.py` for URL normalization (`postgres://` → `postgresql://`), missing `DATABASE_URL` validation, PostgreSQL dialect support, and `get_db()` session lifecycle.
  - Identified that SQLAlchemy `2.1.10` defaults `postgresql://` to `psycopg` (v3); installed `psycopg[binary]==3.3.10` and `python-dotenv==1.2.4` and updated `backend/requirements.txt`.
  - Implemented `backend/app/database.py` (`Base`, `normalize_database_url`, `get_database_url`, `create_db_engine`, `get_engine`, `get_db`), created `backend/.env.example`, and updated `.gitignore` (`!.env.example`).
- **Commit**: `b9ec0c9` (`feat: Configure PostgreSQL database connection`)
- **Verification**:
  - `pytest -v`: `7 passed`.

---

### Entry 4 — User Model & Registration (`POST /api/auth/register`) (2026-12-11)
- **Prompt Summary**:
  - Create the `User` model and Red-phase registration tests, then implement schemas, password hashing, and registration endpoint.
- **AI Assistance**:
  - Defined `User` ORM model in `backend/app/models.py` and shared isolated DB/client fixtures in `backend/tests/conftest.py`.
  - Wrote 6 Red-phase registration tests in `backend/tests/test_auth.py` (success, hashed password persistence, duplicate email `409`, role escalation prevention, invalid email `422`, short password `422`) and confirmed `404` failures.
  - Implemented `UserCreate` / `UserResponse` in `backend/app/schemas.py`, bcrypt `hash_password` / `verify_password` in `backend/app/security.py`, and `POST /api/auth/register` in `backend/app/routers/auth.py`, wired into `backend/app/main.py`.
- **Commit**: `8ad0877` (`feat: Implement user registration`)
- **Verification**:
  - `pytest -v`: `13 passed`.

---

### Entry 5 — User Login & JWT Generation (`POST /api/auth/login`) (2026-12-11)
- **Prompt Summary**:
  - Write login test cases first, implement JWT generation, login schemas, and `POST /api/auth/login`, review edge cases, and commit.
- **AI Assistance**:
  - Added 5 Red-phase login tests in `backend/tests/test_auth.py` (valid JWT response & claims, wrong password `401`, unknown email `401`, case-insensitive/trimmed email, missing password `422`) and confirmed `404` failures.
  - Refactored email validation into `normalize_and_validate_email` and added `LoginRequest` / `TokenResponse` in `backend/app/schemas.py`.
  - Added `create_access_token` (`HS256`) in `backend/app/security.py`, `POST /api/auth/login` in `backend/app/routers/auth.py`, and `JWT_SECRET_KEY` placeholder in `backend/.env.example`.
  - During code review, caught a `bcrypt 5.1.0` `ValueError` on passwords > 72 bytes, wrote `test_login_overlong_password_returns_401` (Red), guarded `verify_password` in `backend/app/security.py` (Green), and added JWT signature verification in `test_login_success_returns_jwt_token`.
- **Commit**: `554e5d9` (`feat: Implement user login and JWT generation`) with `Co-authored-by:` trailer.
- **Verification**:
  - `pytest -v`: `19 passed`.

---

### Entry 6 — JWT Verification & Admin Authorization Dependencies (2026-12-11)
- **Prompt Summary**:
  - Write Red-phase tests for JWT verification, missing/expired/invalid tokens, and admin-only access; implement `decode_access_token`, `get_current_user`, and `require_admin`; commit and update prompt records.
- **AI Assistance**:
  - Created `backend/tests/test_auth_dependencies.py` with 9 Red-phase tests (valid token, missing token `401`, malformed token `401`, wrong signature `401`, expired token `401`, nonexistent user `401`, non-admin on admin route `403`, unauthenticated on admin route `401`, admin access `200`).
  - Implemented `decode_access_token` in `backend/app/security.py` and `get_current_user` / `require_admin` in `backend/app/dependencies.py`.
  - Exported the raw unedited session transcript to `prompts/session-2f41e5c4-9544-407c-a062-d39e899afa66.jsonl`.
- **Commit**: `bca2c38` (`feat: Add JWT verification and admin authorization dependencies`) with `Co-authored-by:` trailer.
- **Verification**:
  - `pytest -v`: `28 passed`.

---

### Entry 7 — `Event` Model, `POST /api/events`, and Editor Interpreter Fix (2026-12-11)
- **Prompt Summary**:
  - Diagnose Pylance `reportMissingImports` in the editor without adding extra config files; add `Event` model and `POST /api/events` following TDD.
- **AI Assistance**:
  - Diagnosed that the editor was using global Python `3.12.10` instead of `backend/venv`, causing `sqlalchemy` import squiggles (temporary `pytest.ini` / `pyrightconfig.json` files were removed as requested).
  - Added `Event` ORM model in `backend/app/models.py` and 6 Red-phase tests in `backend/tests/test_events.py` (`404` failures confirmed).
  - Implemented `EventCreate` / `EventResponse` in `backend/app/schemas.py` and `POST /api/events` (Admin only, unique `event_code` check) in `backend/app/routers/events.py`, wired in `backend/app/main.py`.
- **Commit**: `94938c1` (`feat: Add Event model and admin event creation endpoint`) with `Co-authored-by:` trailer.
- **Verification**:
  - `pytest -v`: `34 passed`.

---

### Entry 8 — Supabase URL Troubleshooting & Startup DB Connection Logging (2026-12-11)
- **Prompt Summary**:
  - Explain Supabase `OperationalError` caused by special characters in `DATABASE_URL`; add startup logging showing database connection success and table creation.
- **AI Assistance**:
  - Identified unencoded `@`/`#` characters in the Supabase password inside `backend/.env` as the cause of `getaddrinfo failed`.
  - Added Red-phase logging/startup tests in `backend/tests/test_database.py` and `backend/tests/test_main.py`.
  - Implemented `verify_database_connection()` and `create_tables()` in `backend/app/database.py`, wired into FastAPI `lifespan` in `backend/app/main.py`, and updated `backend/tests/conftest.py` to keep tests isolated from live Supabase.
- **Commit**: `c8d6e18` (`feat: Add database connection logging on startup`) with `Co-authored-by:` trailer.
- **Verification**:
  - `pytest -v`: `37 passed`.

---

### Entry 9 — Events List, Search, Update, and Delete Endpoints (2026-12-11)
- **Prompt Summary**:
  - Follow TDD to add `GET /api/events`, `GET /api/events/search`, `PUT /api/events/{event_id}`, and `DELETE /api/events/{event_id}` one endpoint at a time with review between steps.
- **AI Assistance**:
  - Wrote 4 Red-phase tests for `GET /api/events` (`405` failures), then implemented `list_upcoming_events()` (`event_datetime > now`, sorted chronologically).
  - Wrote 16 Red-phase tests for `GET /api/events/search` (name, venue, category, date range, price range, excluding past events), `PUT /api/events/{id}` (admin-only, unique `event_code` check), and `DELETE /api/events/{id}` (admin-only).
  - Implemented each endpoint incrementally in `backend/app/routers/events.py`, extracting `_ensure_utc()` and `_get_event_or_404()` helpers.
- **Commits**:
  - `89550ad` (`feat: Add GET /api/events endpoint for upcoming events`)
  - `3bc588e` (`feat: Add event search and update endpoints with delete tests`)
  - `2e65e31` (`feat: Add DELETE /api/events/{event_id} endpoint`) — pushed to `origin/main`
- **Verification**:
  - `pytest -v`: `57 passed`.

---

### Entry 10 — Strict `JWT_SECRET_KEY` Requirement (2026-12-11)
- **Prompt Summary**:
  - Remove the fallback JWT secret key so token signing and verification strictly require `JWT_SECRET_KEY`.
- **AI Assistance**:
  - Added Red-phase tests in `backend/tests/test_auth.py` verifying `get_jwt_secret_key()` raises `ValueError` when missing or blank (`2 failed`).
  - Removed `"dev-secret-key-change-in-production"` from `get_jwt_secret_key()` in `backend/app/security.py` and added an `autouse` `set_test_jwt_secret` fixture in `backend/tests/conftest.py` for isolated tests.
  - Refreshed raw session transcript `prompts/session-2f41e5c4-9544-407c-a062-d39e899afa66.jsonl`.
- **Commit**: `5c1da04` (`refactor: Require JWT_SECRET_KEY without fallback`) with `Co-authored-by:` trailer.
- **Verification**:
  - `pytest -v`: `60 passed`.
