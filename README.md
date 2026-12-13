# ReachInbox Email Scheduler

A full-stack email scheduler: schedule bulk emails for a future time and have them delivered at a controlled rate, surviving restarts without losing or duplicating jobs.

**Stack:** TypeScript, Express 5, BullMQ + Redis, PostgreSQL (Prisma), Elasticsearch, Nodemailer + Ethereal, React + Vite + Tailwind, Google OAuth, Slack OAuth, Bull Board.

For the reasoning behind each design decision, see [docs/EXPLAINED.md](docs/EXPLAINED.md).

## Run it locally

Needs Node 20+ and Docker.

```bash
docker compose up -d              # PostgreSQL, Redis, Elasticsearch

cd backend
cp .env.example .env              # fill in SESSION_SECRET and the Google values
npm install
npm run setup                     # generate Prisma client, create tables
npm run dev                       # API + worker on http://localhost:5000

cd ../frontend                    # second terminal
cp .env.example .env
npm install
npm run dev                       # http://localhost:5173
```

| Command (in `backend/`) | Purpose |
|---|---|
| `npm run worker` | Extra worker process (scale out) |
| `npm test` | Rate limiter and parser tests (needs Redis) |
| `npm run reindex` | Rebuild the search index from PostgreSQL |
| `npm run build && npm start` | Production |

Bull Board: http://localhost:5000/admin/queues (log in first).

### Google login
Create an OAuth client of type *Web application* and add `http://localhost:5000/api/auth/google/callback` as an authorised redirect URI.

### Ethereal email
Nothing to do: on first login a test inbox is generated for you, and **Add Ethereal sender** creates more. To use a fixed account, create one at https://ethereal.email/create and set `SMTP_USER` / `SMTP_PASS`. Open a sent email in the app and click **View in Ethereal**.

### Slack
1. Create an app at https://api.slack.com/apps and enable **Incoming Webhooks**.
2. Add the scope `incoming-webhook`.
3. Slack requires an HTTPS redirect URL. Expose the backend with a tunnel (for example `ngrok http 5000`) and register `https://<tunnel>/api/slack/oauth/callback`.
4. Put the client id, secret and that URL in `.env`, then click **Connect Slack**.

All settings are listed with comments in [`backend/.env.example`](backend/.env.example).

## Architecture

```text
React ──HTTP──> Express API ──> PostgreSQL        (source of truth)
                    │      └──> Elasticsearch     (search copy)
                    └──addBulk──> Redis / BullMQ  (delayed jobs, limit counters, sessions)
                                      │
                                   Worker(s) ──> SMTP (Ethereal)
                                      └────────> Slack webhook
```

### Scheduling
- One request creates a `Batch` and one `Email` row per recipient in a transaction, then adds delayed jobs in bulk. No cron anywhere.
- Email *i* is planned for `start + i × delay`.
- `jobId` is the email id, so the same email cannot be queued twice.

### Persistence and restarts
- Delayed jobs live in Redis (append-only file enabled), rows in PostgreSQL.
- On startup, `recoverPendingEmails()` re-queues any pending row that has no job (Redis data loss, or a crash between the database and queue writes). Sent and failed emails are never touched.
- Overdue emails are sent on startup, still throttled. Sessions are stored in Redis, so users stay logged in.

### Idempotency
- `Idempotency-Key` header + unique `(userId, key)`: a double click or retried request creates nothing new.
- Before sending, a worker atomically sets `sendingStartedAt` (`UPDATE ... WHERE sendingStartedAt IS NULL`). Only one worker can win.
- If a process dies while talking to SMTP, the email is marked **failed** and not resent, because delivery is unknown.

### Concurrency, delay and rate limiting
| Setting | Default | Meaning |
|---|---|---|
| `WORKER_CONCURRENCY` | 5 | Parallel jobs per worker |
| `MIN_DELAY_BETWEEN_EMAILS_MS` | 2000 | **Minimum 2 seconds between sends** per sender |
| `MAX_EMAILS_PER_HOUR_PER_SENDER` | 200 | Hard cap; the compose form can only lower it |

A Redis Lua script atomically books each email a send slot, checking the sender cap, the campaign limit and the delay. The booking is counted immediately, and the same job is moved to that time (`moveToDelayed`). Result:
- safe across many workers and instances, with no in-memory counters;
- nothing is dropped; overflow goes to the next hour with order preserved;
- each job is rescheduled at most once for a limit, so there is no retry storm.

When a sender's quota is reached, one Slack message per sender per hour goes to the connected user. With Slack not connected nothing happens; connecting later needs no restart.

### Behaviour under load (1000+ emails at the same time)
The request only writes rows and queues jobs in bulk. Jobs become due one delay apart. With a limit of 200/hour, 1000 emails are delivered over five hourly windows: the first 200 now, then 200 at the start of each following hour.

## Features

| Requirement | Implementation |
|---|---|
| Scheduling API, relational storage | `POST /api/emails/schedule`, PostgreSQL |
| BullMQ delayed jobs, no cron | `queues/`, `services/delivery.service.ts` |
| Multiple senders | `GET/POST /api/senders`, per-sender SMTP credentials |
| Search | Elasticsearch, `GET /api/emails/search` |
| Queue dashboard | Bull Board (read-only, login required) |
| Persistence, idempotency | Recovery at startup, batch key, atomic claim |
| Concurrency, delay, hourly limit | Env settings, `services/rate-limit.service.ts` |
| Slack on limit hit | OAuth connect, status, disconnect |
| Google login, header, logout | Passport, Redis sessions |
| Compose | Subject, body, CSV/TXT with count, start time, delay, hourly limit |
| Scheduled and Sent tables | Email, subject, time, status; loading, empty and error states |

## Assumptions and trade-offs
- **At-most-once over at-least-once:** an interrupted send is failed rather than risk a duplicate. SMTP gives no way to be exactly-once.
- **Only clearly safe errors are retried** (4xx replies, connection refused). Timeouts after sending are not.
- **Fixed hourly windows** aligned to UTC hours (simple and cheap). Across a boundary, up to twice the limit can be sent within 60 minutes. In IST, windows start at :30.
- **Order is preserved as far as possible;** parallel workers can swap neighbouring emails.
- **A delay longer than the minimum is a schedule spacing,** so observed gaps can vary by about 0.1s. The minimum delay is enforced by a lock at send time.
- **Limit delays appear on the dashboard when the email comes due**, not at scheduling time.
- The Lua script builds key names itself, so it assumes a single Redis, not Redis Cluster.
- Search is eventually consistent. If Elasticsearch is down, sending continues; run `npm run reindex` afterwards.
- SMTP passwords are stored unencrypted, acceptable only for throwaway Ethereal accounts.
- The UI is deliberately plain and does not aim to match the Figma file.
