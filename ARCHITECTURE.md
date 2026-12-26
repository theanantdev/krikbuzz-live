# Architecture

Krikbuzz separates the user interface, API, durable match state, and live
delivery. PostgreSQL is the source of truth; WebSockets deliver committed
updates, and Redis distributes events between API instances.

## System overview

```mermaid
flowchart LR
  Fan[Fan browser]
  Admin[Admin browser]
  Web[Next.js web app]
  API[Express API and WebSocket hub]
  PG[(PostgreSQL)]
  Redis[(Redis)]
  LLM[OpenAI-compatible model API]

  Fan --> Web
  Admin --> Web
  Web -->|HTTP and server actions| API
  Fan -->|WebSocket /ws| API
  Admin -->|WebSocket /ws| API
  API <--> PG
  API <--> Redis
  API -->|AI jobs| LLM
```

The Next.js server fetches initial match, scorecard, chat, and summary snapshots.
Browser clients then receive live balls and auxiliary events over WebSockets;
they do not poll the match API for live updates.

## Container deployment

`compose.yml` defines PostgreSQL, Redis, a one-shot migration service, the API,
and the web app. Migrations wait for PostgreSQL to become healthy; the API waits
for migrations to succeed and Redis to become healthy; the web app waits for
the API health check. Host ports can be changed with the `*_HOST_PORT`
variables in the optional root `.env` file, using [.env.example](.env.example)
as the template. Both API containers load `apps/api/.env`; Compose overrides
the database and Redis URLs so they resolve to the PostgreSQL and Redis
services, not `localhost`.

The web container uses `API_BASE_URL` to reach the API over the Compose network.
`NEXT_PUBLIC_API_BASE_URL` is compiled into browser code for its WebSocket
connection, so it must use a browser-reachable API address and the web image
must be rebuilt when that address changes.

## Runtime components

### Web app

- The home page lists matches and subscribes to match streams.
- A match detail page renders the current scorecard, recent-over ticker, fan
  chat, and the AI popup for Ask the match and innings highlights.
- The admin area schedules matches and exposes match controls.
- Server actions call the API for authenticated chat and public Ask-the-match
  requests. Shared schemas in `packages/shared` define the live and auxiliary
  event contracts.

### API process

`apps/api/src/index.ts` connects PostgreSQL and Redis, then starts the
Express server, WebSocket hub, match scheduler, and AI worker. REST endpoints
are mounted under `/api`; `/ws` upgrades connections on the same HTTP server.
Helmet, CORS checks, JSON size limits, token/role middleware, and rate limits
are applied at the API boundary.

### Persistence

Drizzle schemas and migrations live under `apps/api/src` and
`apps/api/drizzle/migrations`.

| Data                | Purpose                                                      |
| ------------------- | ------------------------------------------------------------ |
| `users`             | Password hash, profile, and `fan`/`admin` role               |
| `matches`           | Match status, teams, cycle, current innings, sequence cursor |
| `innings`           | Per-cycle innings state, batting/bowling teams, target       |
| `balls`             | Durable, sequenced delivery facts and scoreboard snapshots   |
| `predictions`       | One prediction per user/innings/over/cycle and settlement    |
| `chat_messages`     | Persistent per-match fan chat                                |
| `ai_jobs`           | Retryable asynchronous commentary and summary work           |
| `innings_summaries` | Three verified highlights per completed innings              |

Match writes use PostgreSQL transactions and a row lock on the match. A ball is
stored with an increasing match-wide `seq`; the demo's `cycle` can change while
that sequence continues. Scoreboards count legal deliveries for overs and run
rate.

## Live delivery and reconnect

```mermaid
sequenceDiagram
  participant Scheduler
  participant API
  participant PG as PostgreSQL
  participant Redis
  participant Hub as WebSocket hub
  participant Fan

  Scheduler->>API: Generate or administer delivery
  API->>PG: Lock match, update innings, insert ball and AI jobs
  PG-->>API: Commit delivery with next seq
  API->>Hub: Publish to local match room
  API->>Redis: Publish ball to shared channel
  Redis-->>Hub: Fan out to other API instances
  Fan->>Hub: Connect with matchId and last applied since seq
  Hub->>PG: Replay ordered balls after cursor
  PG-->>Hub: Sequenced delivery pages
  Hub-->>Fan: Replay, then live balls in order
```

- The API publishes a ball only after its database transaction commits.
- Each WebSocket client supplies its last **applied** sequence as `since`.
  The hub replays persisted events in order before the client joins live
  delivery.
- `OrderedRoom` advances a client's cursor only after enqueue succeeds. A
  sequence gap triggers database reconciliation; a slow client is closed and
  can reconnect from its cursor.
- Redis Pub/Sub carries balls and auxiliary events between API instances.
  PostgreSQL replay repairs missed Redis publications and reconnect gaps.
- Auxiliary events include chat, commentary, leaderboard, match status, and
  innings summaries. With `events=1`, a new client also receives the latest
  stored chat messages.

The ball endpoint returns all cycles by default. An optional cycle filter limits
scorecard history for the looping demo.

## Match simulation and predictions

The scheduler seeds match `demo`, ensures a future match exists, and advances
due matches. The demo uses a 2.5-second delivery interval and begins a new
cycle with new teams after completion. The engine models two innings, legal
balls, extras, wickets, free hits, targets, and match results.

Predictions are accepted only for the current next over and are serialized
against delivery writes using the match row lock. At the end of an over,
predictions are scored as 10 points for the correct runs bucket, 3 for an
adjacent bucket, and 0 otherwise. A partial final over is voided.

## AI flows

- **Commentary:** Each committed ball enqueues a commentary job. The worker
  builds candidate lines only from that ball's facts; the model selects a line.
  Work happens after commit, so model latency does not block score delivery.
- **Ask the match:** The model classifies a question into a finite supported
  intent. The API reads the answer from match/ball data; the model does not
  supply statistic values. Unsupported questions receive a refusal.
- **Innings summary:** An innings-ending ball enqueues a job that derives score,
  run rate, boundaries, and leading batter from stored rows. The model selects
  three highlights from those verified facts; a deterministic fallback is used
  if selection fails.
- **Chat moderation:** Messages are checked before persistence. Clearly abusive
  text is rejected locally; the configured model checks the message content.
  If moderation is unavailable, the API fails closed with `503` rather than
  accepting an unchecked message.

The worker claims jobs with `FOR UPDATE SKIP LOCKED`, retries failures with
backoff, and publishes completed commentary and summaries as auxiliary
WebSocket events.

## Authentication and limits

- Passwords are hashed with Argon2id. JWTs use HS256 and expire after 15 minutes.
- Signup always assigns the `fan` role. Admin authorization is enforced by
  server middleware; role changes are operator-controlled.
- Chat is limited to five messages per user per ten seconds using Redis.
- The WebSocket hub validates the match ID and origin, rejects client messages,
  and limits buffered output for slow connections.

## Scaling considerations

Redis Pub/Sub enables multiple API instances to fan out updates, while each
instance owns its connected sockets and room memberships. PostgreSQL remains
the durable replay source. The current hub defaults to at most 10,000 connected
clients per API process, and each socket is disconnected if its buffered output
exceeds 1 MiB. The PostgreSQL pool is capped at 10 connections per API process.

These are implementation limits, not a claim of a 100,000-fan deployment.
At higher fan counts, monitor per-instance socket/network load, Redis publish
throughput, PostgreSQL replay/reconciliation load, and AI provider capacity.
Load testing and capacity tuning are required before raising client limits.
