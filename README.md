# LocalMeet — Local Meetup RSVP Tracker

A full-stack meetup discovery and RSVP application built for the Dexqbit Full Stack
Engineer assessment: **Next.js** (frontend) + **Node.js/Express** (backend) + **MySQL**
(storage), fully containerized with Docker Compose.

## Quick start

```bash
cp .env.example .env
docker compose up
```

Then open **http://localhost:3000**. That's it — no manual database setup, no manual
migration step, no manual seeding. The backend container waits for MySQL to be ready,
runs all pending migrations, seeds demo data, and then starts the API. This works cold
(first run) and on repeat runs (`docker compose down && docker compose up`) without
duplicating data.

| Service  | URL                          |
|----------|------------------------------|
| Frontend | http://localhost:3000        |
| Backend  | http://localhost:4000/api    |
| MySQL    | localhost:3306               |

## Demo accounts

These are development-only seed credentials, not real accounts. There is no
registration flow — per the assessment, users are seeded directly into the database.

| Email                     | Password        | Role  |
|----------------------------|-----------------|-------|
| alice@localmeet.test       | DemoPass123!    | USER  |
| bob@localmeet.test         | DemoPass123!    | USER  |
| asbir@localmeet.test       | DemoPass123!    | USER  |
| riya@localmeet.test        | DemoPass123!    | USER  |
| vishnu@localmeet.test      | DemoPass123!    | USER  |
| admin@localmeet.test       | AdminPass123!   | ADMIN |

(The ADMIN role exists in the schema for future use but is not required or exercised by
the core assessment flows — no admin dashboard was built, to avoid scope creep. See
"Trade-offs" below.)

## Features implemented

**Required (per assessment):**
- Login with seeded users (no registration), JWT-based sessions via httpOnly cookie
- Browse meetups, view meetup details, create a meetup, RSVP (GOING / MAYBE / DECLINED)
- View who's attending a given meetup
- Only the creator of a meetup can edit or delete it — enforced server-side
- Normalized MySQL schema with foreign keys and constraints; no orphaned or
  duplicate/conflicting data possible
- Single-command Docker boot (`docker compose up`), migrations run automatically
- REST API with proper status codes and structured error responses

**Added beyond the minimum (kept deliberately small):**
- Categories (relational, not hardcoded) with filtering
- Server-side search (title/description/location) and pagination
- Capacity limits on meetups, enforced with a database transaction + row locking
  so concurrent RSVPs can't overshoot capacity
- Soft-cancellation (`status = CANCELLED`) instead of hard delete once a meetup has
  RSVP history, to preserve attendee records

**Explicitly not built**, to keep the 5-day scope realistic and the delivered pieces
solid: notifications, a waitlist system, an admin dashboard, calendar/ICS export, map
integration, Swagger/OpenAPI docs, and an automated test suite. See "Trade-offs" for why.

## Architecture

```
Browser
   │  fetch() with credentials: 'include'
   ▼
Next.js (App Router, client components)  ──── port 3000
   │  REST calls to NEXT_PUBLIC_API_URL
   ▼
Express REST API (TypeScript)            ──── port 4000
   │  mysql2 (parameterized queries / prepared statements)
   ▼
MySQL 8                                  ──── port 3306
```

Backend layering: `routes → controllers → services → repositories`.
- **routes**: wire HTTP verbs/paths to controllers, attach middleware (auth, rate limit)
- **controllers**: parse/validate request, call a service, shape the HTTP response
- **services**: business logic — this is where ownership checks and RSVP transaction
  logic live
- **repositories**: the only layer that touches SQL

## Authentication

`POST /api/auth/login` verifies the email exists, compares the password against the
bcrypt hash, and on success signs a JWT (`{ userId, role }`) with a server-side secret
(`JWT_SECRET`, from an environment variable — never hardcoded). The token is set as an
**httpOnly cookie**, not localStorage, so it can't be read or exfiltrated by JavaScript
(mitigates XSS token theft). `authenticate` middleware reads that cookie (or, for
API-testing convenience, an `Authorization: Bearer` header) on every protected route,
verifies the signature, and attaches `req.user = { userId, role }`.

## Authorization / ownership enforcement

This is the assessment's core evaluation point, so it's worth being explicit about
**where** it lives: not in the frontend (hiding an Edit button is a UX nicety, not
security), and not even in the controller — it lives in `meetups.service.ts`, in a
single `assertOwnership()` function that every mutating operation (`updateMeetup`,
`cancelOrDeleteMeetup`) calls before touching the database:

```ts
async function assertOwnership(meetupId: number, userId: number) {
  const [rows] = await pool.query('SELECT created_by FROM meetups WHERE id = :id', { id: meetupId });
  const meetup = rows[0];
  if (!meetup) throw ApiError.notFound('This meetup no longer exists.');
  if (meetup.created_by !== userId) throw ApiError.forbidden('You do not own this meetup.');
}
```

Two things matter here: `userId` comes from the **verified JWT**, never from the request
body — so a client can't just send `{ "userId": 1 }` and pretend to be user 1. And
`created_by` is re-read from the database on every call, not cached or trusted from an
earlier response. A non-owner request gets a `403`, an unauthenticated request gets `401`.

## Database schema

```
users (id, name, email, password_hash, role, is_active, ...)
   │ 1
   │
   │ N
categories (id, name)          meetups (id, title, ..., category_id FK, created_by FK, capacity, status)
        │ 1                          │ 1
        │                            │
        │ N                          │ N
        └──────────────────────►  meetups.category_id        rsvps (id, meetup_id FK, user_id FK, status)
                                                                   │
                                                          UNIQUE(meetup_id, user_id)
```

Key integrity decisions:
- `rsvps.meetup_id` and `rsvps.user_id` are both `ON DELETE CASCADE` — deleting a user or
  a meetup can never leave an orphaned RSVP row.
- `UNIQUE (meetup_id, user_id)` on `rsvps` is what makes "no duplicate RSVPs" a database
  guarantee, not just an application-level check. Changing your RSVP is an
  `INSERT ... ON DUPLICATE KEY UPDATE`, so it updates the existing row instead of
  inserting a second one.
- `meetups.category_id` is `ON DELETE SET NULL` — deleting a category shouldn't delete
  the meetups in it.
- `CHECK (end_time > start_time)` and `CHECK (capacity >= 0)` at the database level, not
  just in Zod validators, so integrity holds even against a direct SQL client.
- Why a separate `rsvps` table instead of a status column on `meetups`? Because RSVP is
  inherently a many-to-many relationship (many users, many meetups, one status per pair)
  — a status column on `meetups` can't represent "which users are going," only "is this
  meetup going," which isn't the actual requirement.

## Capacity & concurrency

Two users clicking "Going" on the last open seat at the same moment must not both
succeed. `rsvps.service.ts` wraps the RSVP write in a transaction: it locks the meetup
row (`SELECT ... FOR UPDATE`) and the meetup's existing GOING rows before counting them,
so the second concurrent request blocks until the first commits, then re-checks capacity
against the now-current count. This is the one piece of business logic worth walking
through live — it's a genuine race condition, not a contrived one.

## Docker / automatic migrations

`docker compose up` starts three services: `mysql`, `backend`, `frontend`.
`docker-compose.yml` gives `mysql` a healthcheck (`mysqladmin ping`), and `backend`
`depends_on: mysql: condition: service_healthy` — so Compose won't even start the
backend container until MySQL is accepting connections. As a second safety net (healthy
≠ instantly connectable under load), the backend's `entrypoint.sh` also polls the
database directly (`wait-for-db.js`) before doing anything else. Only then does it run
`migrate.js` (applies any `.sql` file in `database/migrations/` not yet recorded in a
`_migrations` tracking table, in filename order — safe to re-run) and `seed.js`
(idempotent — looks up rows by natural key like email/title before inserting, so
re-running never duplicates data), then finally starts the API server.

## API summary

All responses follow `{ success, data }` or `{ success: false, error: { code, message } }`.

```
POST   /api/auth/login              GET  /api/meetups
POST   /api/auth/logout             GET  /api/meetups/mine        (auth)
GET    /api/auth/me      (auth)     GET  /api/meetups/:id
                                     POST /api/meetups             (auth)
GET    /api/categories              PUT  /api/meetups/:id         (auth, owner)
                                     DELETE /api/meetups/:id       (auth, owner)
GET    /api/meetups/:id/rsvps       POST/PUT /api/meetups/:id/rsvp (auth)
GET    /api/users/me/rsvps (auth)   DELETE /api/meetups/:id/rsvp  (auth)
```

## Security checklist

bcrypt password hashing · JWT signature verification on every protected route ·
ownership re-derived server-side, never trusted from the client · parameterized queries
everywhere (no string-concatenated SQL) · Zod validation on all write endpoints · Helmet
· CORS restricted to a configured origin (not `*`) · rate limiting (tighter on `/login`)
· secrets via environment variables, `.env` gitignored · `password_hash` never included
in any API response · no stack traces or raw DB errors returned to the client in
production.

## Trade-offs & what I'd do with more time

- **Cut, deliberately**: notifications, waitlist, admin dashboard, calendar/ICS export,
  map embeds, Swagger docs, and a full automated test suite. The assessment's actual
  evaluation criteria are schema integrity, server-side authorization, code quality,
  JWT correctness, Docker reliability, and REST design — none of those require a
  notification center. Given a 5-day window, I prioritized making the required surface
  area correct and explainable over maximizing feature count.
- **Soft-cancel vs. hard delete**: I only hard-delete a meetup that has zero RSVPs;
  anything with RSVP history gets `status = CANCELLED` so attendee history isn't
  destroyed by a creator's delete action.
- **Cookie vs. header auth**: httpOnly cookie is the default (safer against XSS); the
  API also accepts a Bearer token for scripted/Postman testing.
- **With more time**: I'd add an integration test suite around the ownership middleware
  and the RSVP capacity transaction specifically — those are the two places where a
  subtle bug is expensive — and a small Postman collection for manual API walkthroughs.
