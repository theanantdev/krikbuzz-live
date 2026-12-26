# Krikbuzz Live

Krikbuzz Live is a mobile-first cricket match centre with live scores,
ball-by-ball updates, fan chat, predictions, and AI match features.

## Features

- A continuously simulated `demo` match and admin-scheduled matches.
- Live scoreboard, innings scorecards, recent-over ticker, and ball-by-ball
  commentary.
- WebSocket updates with ordered replay after reconnect.
- Fan chat with persistent history, rate limiting, and AI moderation.
- Over-by-over predictions and a live leaderboard.
- Ask the match answers supported questions from stored match data. Innings
  highlights are generated asynchronously and delivered live.
- Admin controls for scheduling and controlling matches.

See [ARCHITECTURE.md](ARCHITECTURE.md) for component responsibilities and event
flows, [docs/API.md](docs/API.md) for the HTTP/WebSocket contract, and the
[Postman collection](docs/krikbuzz.postman_collection.json) for request examples.

## Stack

- **Web:** Next.js 16, React 19, TypeScript, Tailwind CSS
- **API:** Express 5, TypeScript, WebSockets (`ws`)
- **Data:** PostgreSQL 17 with Drizzle ORM; Redis 7 for rate limits and
  cross-instance event fan-out
- **AI:** OpenAI-compatible chat-completions API, configured through environment
  variables
- **Workspace:** pnpm 12.30.1

## Local setup

Requirements: Node.js compatible with Next.js 16, pnpm 12.30.1, and Docker
Compose.

1. Install dependencies and start PostgreSQL and Redis:

   ```sh
   pnpm install
   pnpm db:up
   ```

   Compose exposes PostgreSQL on `localhost:5432` and Redis on
   `localhost:6379`. The local PostgreSQL credentials/database are defined in
   [compose.yml](compose.yml).

2. Create `apps/api/.env` with the required API settings:

   ```dotenv
   NODE_ENV=development
   PORT=8080
   DATABASE_URL=postgres://krikbuzz:krikbuzz_dev@localhost:5432/krikbuzz-live
   REDIS_URL=redis://localhost:6379
   ALLOWED_ORIGINS=http://localhost:3000
   JWT_SECRET=<replace-with-output-of-openssl-rand-hex-32>
   LLM_BASE_URL=https://api.openai.com/v1
   LLM_API_KEY=
   LLM_MODEL=
   ```

   Generate a valid `JWT_SECRET` locally with `openssl rand -hex 32`; replace
   the placeholder with its 64-character output. `DATABASE_URL`, `REDIS_URL`,
   `ALLOWED_ORIGINS`, `JWT_SECRET`, and `LLM_BASE_URL` are required. `PORT`
   defaults to `8080`; `LLM_API_KEY` and `LLM_MODEL` are optional. Use an
   OpenAI-compatible `LLM_BASE_URL` and set `LLM_API_KEY` to enable model-backed
   intent classification, moderation, commentary selection, and highlight
   selection. Without a working moderation provider, chat sends fail with
   `503`; deterministic, data-grounded commentary and summary fallbacks remain
   available.

3. Apply database migrations:

   ```sh
   pnpm db:migrate
   ```

4. Start the API and web app:

   ```sh
   pnpm dev
   ```

   Open [http://localhost:3000](http://localhost:3000). The API health check is
   available at [http://localhost:8080/api/health](http://localhost:8080/api/health).
   The API initializes the `demo` match and starts its scheduler, AI worker,
   and WebSocket service.

The web app defaults to an API at `http://localhost:8080`. For a remote or
containerized deployment, configure `API_BASE_URL` for server-side requests and
`NEXT_PUBLIC_API_BASE_URL` for the browser's WebSocket connection in the web
app environment. Add the browser origin to API `ALLOWED_ORIGINS`.

To run either app separately:

```sh
pnpm --filter @krikbuzz/api dev
pnpm --filter @krikbuzz/web dev
```

## Useful commands

| Command                             | Purpose                                  |
| ----------------------------------- | ---------------------------------------- |
| `pnpm db:up`                        | Start local PostgreSQL and Redis         |
| `pnpm db:down`                      | Stop the Compose services                |
| `pnpm db:migrate`                   | Apply Drizzle migrations                 |
| `pnpm db:generate`                  | Generate a migration from schema changes |
| `pnpm test`                         | Run API tests                            |
| `pnpm --filter @krikbuzz/api build` | Type-check/build the API                 |
| `pnpm --filter @krikbuzz/web lint`  | Lint the web app                         |
| `pnpm --filter @krikbuzz/web build` | Build the web app                        |
| `pnpm format:check`                 | Check repository formatting              |

## Authentication and admin access

Signing up creates a `fan`; there is no public role-upgrade endpoint or default
admin account. Admin routes require an operator-provisioned admin account.
Promote accounts only through a controlled database operation. See
[docs/API.md](docs/API.md) for auth rules and endpoint details.

## Postman

Import [docs/krikbuzz.postman_collection.json](docs/krikbuzz.postman_collection.json)
into Postman. Its default `baseUrl` targets the local API. Set the collection
password/token variables for your test fan and an already-provisioned admin.
Use a newly scheduled match when testing the first-over prediction lock.
