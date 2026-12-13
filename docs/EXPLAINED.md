# How it works, and why

Read this next to the code. Each section gives the problem, the previous behaviour, the fix and a likely interview question.

## Life of an email
1. `controllers/email.controller.ts` validates the request and extracts addresses.
2. `services/email.service.ts` saves the rows, then queues one delayed job each.
3. When a job is due, BullMQ hands it to `services/delivery.service.ts`.
4. The worker books a slot, waits if needed, claims the row, sends, records the result.

## 1. Authentication and authorisation
- **Was:** routes trusted a `userId` sent by the browser, so anyone logged in could read others' data.
- **Now:** the id comes only from the session (`currentUserId`), and every query filters by it.
- **Why:** *authentication* says who you are; *authorisation* says what you may touch. Checking only the first is a very common API flaw (IDOR).
- **Q:** Why 404 rather than 403 for someone else's email? *So ids cannot be probed.*

## 2. Sessions, CSRF, OAuth state
- Sessions are in Redis (`config/session-store.ts`), so restarts and multiple instances work.
- Production cookies are `SameSite=None`, so writes from foreign origins are rejected.
- Google and Slack flows carry a random `state`. Slack's is single-use and maps to the user on the server.

## 3. Delayed jobs instead of cron
- A cron polls "is anything due?" on a timer. A delayed job sits in a Redis sorted set scored by its due time.
- `addBulk` queues 1000 jobs with a few round trips.
- **Q:** What if the server is off at the due time? *The job is still in Redis and runs when a worker returns.*

## 4. Rate limiting
- **Was:** all jobs woke together, one sent, the rest re-added themselves as *new* jobs: about 350 runs for 15 emails, in random order.
- **Now:** each job **reserves** a slot and moves itself there once.
- **Why Lua:** "read the count, check it, increment it" as three calls has a race: two workers both read 199 and both send. Redis runs a script as one uninterrupted step.
- **Why two hourly counters:** the sender cap protects the mailbox; the campaign limit is the user's own choice and must not stall other campaigns.
- **The extra gap lock** (`SET key NX PX`) guarantees spacing even if two campaigns share a sender.
- **Stale reservations:** after downtime, old slots are booked again so overdue mail does not burst out.
- **Q:** Fixed or sliding window? *Fixed: one counter per hour, cheap, but allows a burst across the boundary. A sliding window log is exact but stores every send.*

## 5. Idempotency and delivery guarantees
There are three layers: request (batch key), queue (`jobId`), and send (atomic claim on the row).

The hard case: SMTP accepts the message, then the process dies before writing `SENT`. The database cannot know what happened.
- Retry: *at-least-once*, possible duplicate.
- Do not retry: *at-most-once*, possible loss, but visible as `FAILED`.

The assignment forbids duplicates, so this project chooses at-most-once.

**Q:** Why not "check status, then send"? *Two workers can both pass the check. A conditional `UPDATE` checks and changes in one step.*

## 6. Retries
Only errors that prove nothing was delivered are retried, with exponential backoff. A 550 (bad address) fails at once. `UnrecoverableError` tells BullMQ to stop.

## 7. Recovery
Two stores can disagree: a row is saved but queueing fails. PostgreSQL is the source of truth and the startup check rebuilds missing jobs. Using `jobId` makes repeating it harmless.
- **Q:** What would you use instead at larger scale? *A transactional outbox.*

## 8. Search
PostgreSQL holds the truth; Elasticsearch holds a searchable copy. Filtering by user and status happens inside the query, so pagination is correct. Indexing errors are logged and never block sending.

## 9. Multiple senders
Each `Sender` has its own SMTP settings, and one transporter is cached per sender. Users may only use allowed SMTP hosts, otherwise the server could be used to probe internal networks (SSRF).

## Five-minute demo
Set `RATE_LIMIT_WINDOW_MS=60000` in `.env`.
1. Log in, connect Slack.
2. Upload a CSV of 8 addresses with hourly limit 3 and delay 2. Three send, five move to later windows, Slack gets a message.
3. Show Scheduled, Sent, Bull Board and search.
4. Schedule an email two minutes ahead, stop the backend, start it again, and watch it send.

## Ideas to extend it
Encrypt SMTP passwords, sliding-window limits, cancel or pause a campaign, metrics, CI running `npm test`.
