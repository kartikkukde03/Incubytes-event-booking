# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built using Test-Driven Development (TDD), combining a **FastAPI + SQLAlchemy** REST API with an avant-garde editorial **React + TypeScript + Tailwind CSS v4** single-page application.

---

## Project Overview

StagePass allows users to discover upcoming live events across Indian venues, search and filter by criteria, reserve tickets with concurrency-safe atomic inventory updates, and manage digital ticket passes. Administrators have dedicated controls to create, update, delete, and allocate additional tickets to events.

### Core Functionality

* **Authentication & Role-Based Access Control (RBAC)**
  * User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) with bcrypt password hashing and HS256 JWT bearer authentication.
  * Distinct `user` and `admin` roles enforced at API boundaries via `get_current_user` and `require_admin`.
* **Event Discovery, Search & Filtering**
  * Upcoming event feed (`GET /api/events`) and filtered search (`GET /api/events/search`) supporting keyword search (`search` / `name`), venue (`venue_id` / `venue`), category (`category`), date range (`start_date`, `end_date`), price range (`min_price`, `max_price`), and sorting (`sort`).
  * Live server-computed `available_tickets`, `category_counts`, and featured headliner spotlight.
* **Atomic Quantity Booking & Exact Pricing**
  * Quantity-based booking via `POST /api/events/{event_id}/book` (`{ "tickets": N }`) and `POST /api/bookings`.
  * Atomic SQL `UPDATE` counter guard ensures concurrent requests cannot oversell (`total_tickets - booked_tickets >= quantity`) and automatically transitions events to `SOLD_OUT` when capacity reaches zero.
  * Enforces unique `ticket_code`, whole-integer ticket counts (`>= 1`), promo code validation (`GET /api/promo-codes/{code}`), and exact pricing (`ticket_price_inr * quantity`, minus optional promo discount).
* **Same-Day Start Date & Time Enforcement**
  * Both backend booking/cancellation guards and frontend bookable/cancellable checks parse `event_date` + `event_time` together so events that have already started on the current day cannot be booked or cancelled.
* **My Bookings & Cancellation**
  * Digital ticket vault (`GET /api/bookings/me`) displaying booking reference (`SP-IND-XXXX`), event/venue details, archival back face, and `POST /api/bookings/{booking_id}/cancel` (with `PATCH` compatibility) to cancel confirmed bookings before start time and atomically restore tickets.
* **Admin Console (`/admin`)**
  * Protected admin interface to create (`POST /api/events`), update (`PUT /api/events/{event_id}`), delete (`DELETE /api/events/{event_id}`, blocked with `409 Conflict` if bookings exist), and allocate extra seats (`POST /api/events/{event_id}/add-seats`).

---

## Tech Stack

* **Backend:** Python, FastAPI `0.167.0`, SQLAlchemy `2.1.10`, Pydantic `2.14.4`, `python-jose` (HS256 JWT), `bcrypt`, `psycopg[binary]`, `uvicorn`, `pytest`.
* **Database:** PostgreSQL (Supabase-compatible via `DATABASE_URL`) or SQLite for local/isolated testing.
* **Frontend:** React `19.3.1`, TypeScript `7.0.2`, Vite `8.4.2`, Tailwind CSS `4.3.5`, React Router DOM `7.18.7`, Lucide icons, Vitest `5.1.2`, Testing Library.

---

## Local Setup & Running Instructions

### Prerequisites

* Python **3.12+**
* Node.js **20+** & `npm`
* PostgreSQL connection string (or SQLite URL) configured in `backend/.env`

### 1. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

* **Windows (PowerShell):** `.\venv\Scripts\Activate.ps1`
* **macOS / Linux:** `source venv/bin/activate`

Install dependencies and configure environment variables:

```bash
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your database URL, JWT secret, CORS origins, and admin seed credentials:

```env
DATABASE_URL=postgresql://...   # or sqlite:///./stagepass.db for local SQLite
JWT_SECRET_KEY=replace-with-a-long-random-secret-key
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-admin-password
```

Seed the database (5 Indian venues, 8 upcoming Indian events, 2 promo codes `STAGE10` & `DESIVIBE`, and optional Admin user):

```bash
python -m app.seed
```

Start the FastAPI backend server on `http://127.0.0.1:8000`:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify API health: `GET http://127.0.0.1:8000/health` returns `{"status": "healthy"}`.

### 2. Frontend Setup

In a new terminal from the repository root:

```bash
cd frontend
npm install
npm run dev -- --port 5173
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api` and `/health` requests to `http://127.0.0.1:8000` (configured in `frontend/vite.config.ts`).

---

## Test Report

All automated suites were executed after the final code changes with **zero failures** and **zero skipped tests**.

### Backend Test Suite (`pytest`)

Command:
```bash
cd backend
.\venv\Scripts\python.exe -m pytest -q
```

Result:
```text
53 passed, 1 warning in 32.34s
```

Covered backend modules & suites (`backend/tests/`):
* `test_main.py` — Health check & FastAPI lifespan startup
* `test_database.py` — Database URL normalization, engine/session lifecycle, legacy schema migration
* `test_auth.py` — Registration, duplicate email `409`, role escalation prevention, password byte bounds, login & JWT signing
* `test_auth_dependencies.py` — Bearer verification, expired/malformed tokens, `require_admin` RBAC
* `test_seed.py` — Idempotent Indian venues/events/promo seed script & admin provisioning
* `test_events.py` — Venues listing, `/api/events` & `/api/events/search` filters (name, venue, category, date range, price range, sort), admin-only `POST`/`PUT`/`DELETE`/`add-seats`, duplicate `ticket_code`, booking-protected delete `409`
* `test_bookings.py` — Promo code validation, `POST /api/events/{id}/book` & `POST /api/bookings`, atomic oversell prevention, exact pricing & promo discount calculation, `GET /api/bookings/me`, `POST` & `PATCH` cancellation, double-cancel rejection, same-day `event_date` + `event_time` enforcement

### Frontend Test Suite (`vitest`) & Build Verification

Commands:
```bash
cd frontend
npm run typecheck
npm run test:run
npm run build
```

Results:
```text
tsc --noEmit -> 0 errors

Test Files  14 passed (14)
Tests       35 passed (35)

vite build  -> dist/ built in 3.06s
```

Covered frontend test files (`frontend/src/`):
* `api/client.test.ts` (3 tests)
* `utils/formatters.test.ts` (4 tests)
* `context/AuthContext.test.tsx` (2 tests)
* `components/ui/Modal.test.tsx` (1 test)
* `components/layout/Navbar.test.tsx` (2 tests)
* `components/events/EventCard.test.tsx` (3 tests)
* `components/events/EventFiltersBar.test.tsx` (2 tests)
* `components/events/BookingModal.test.tsx` (3 tests)
* `components/events/HostEventModal.test.tsx` (1 test)
* `components/bookings/BookingTicketCard.test.tsx` (3 tests)
* `pages/AuthPage.test.tsx` (3 tests)
* `pages/EventsPage.test.tsx` (3 tests)
* `pages/MyBookingsPage.test.tsx` (2 tests)
* `pages/AdminPage.test.tsx` (3 tests)

---

## Application Screenshots

> *Note: Local automated browser screenshot capture via Chrome DevTools MCP could not attach in this environment because Chrome remote debugging (`DevToolsActivePort`) was not enabled. Once captured, place PNG screenshots under `docs/screenshots/` and link them below:*
>
> * `docs/screenshots/login.png` — Sign In & Registration view
> * `docs/screenshots/events.png` — Events Discovery homepage, featured spotlight & multi-criteria filters
> * `docs/screenshots/booking-modal.png` — Ticket quantity booking modal with live collector stub & promo preview
> * `docs/screenshots/my-bookings.png` — My Bookings digital ticket vault & cancellation dialog
> * `docs/screenshots/admin-console.png` — Admin Console for event CRUD & seat allocation

---

## My AI Usage

### AI Tools Used
* **Antigravity (Gemini 4 Hydrogen)** — Primary coding assistant across backend architecture, TDD red-green-refactor cycles, frontend React/Tailwind implementation, debugging, and verification.

### How I Used AI
1. **Architecture & TDD Planning:** Broke the Event Ticket Booking System specification into small incremental backend and frontend milestones, writing failing unit/integration tests before each endpoint or UI feature.
2. **Backend Engineering:** Generated initial SQLAlchemy models, Pydantic validation schemas, JWT auth dependencies, atomic SQL booking counter updates, idempotent Indian seed data, and shared date/time parsing utilities (`app/time_utils.py`).
3. **Frontend Design & Implementation:** Built typed API clients, `AuthContext`, reusable UI primitives, and responsive Tailwind CSS v4 editorial StagePass views (`AuthPage`, `EventsPage`, `BookingModal`, `MyBookingsPage`, `AdminPage`) paired with Vitest + React Testing Library specs.
4. **Gap Audit & Spec Alignment:** Used AI to audit the refactored StagePass v2 implementation directly against the original kata specification, catching and fixing discrepancies one by one (`POST /api/events` admin RBAC, `GET /api/events/search` with date/price range filters, `POST /api/events/:id/book` uncapped quantity & exact pricing, `POST /api/bookings/:id/cancel`, and same-day `event_time` enforcement).
5. **Transparency & Attribution:** Recorded session transcripts unedited in `prompts/` and added `Co-authored-by:` commit trailers across AI-assisted commits.

### Reflection on AI Impact
Using AI inside a strict Red-Green-Refactor loop dramatically accelerated boilerplate, test scaffolding, and cross-stack consistency between FastAPI schemas and TypeScript interfaces. The biggest risk observed during development was subtle requirement drift during UI/domain refactors (for example, introducing a convenience fee, capping quantity at 10, or relaxing `POST /api/events` authorization); treating tests and an explicit line-by-line spec audit as non-negotiable guardrails caught those regressions early and kept the codebase clean, verifiable, and maintainable.
