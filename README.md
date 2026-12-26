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

## Run the entire project with Docker

Docker Compose builds and runs the web app, API, database, and Redis. It applies
database migrations before starting the API. One `docker compose up` builds
both app Dockerfiles; you do not need to build or start them separately.

1. If you do not already have an API environment file, create it and set a
   secure JWT secret:

   ```sh
   cp apps/api/.env.example apps/api/.env
   openssl rand -hex 32
   ```

   Paste the generated 64-character hexadecimal value into
   `apps/api/.env` as `JWT_SECRET`. Compose reads this file for both the
   migration and API containers, and overrides its localhost database/Redis
   URLs with Docker service addresses. Configure `LLM_API_KEY` there if you
   want model-backed features and moderation. The root `.env` is optional; copy
   [.env.example](.env.example) to customize published ports or database
   settings. The example database credentials are for local development only.

2. Build and start all services:

   ```sh
   docker compose up --build -d
   ```

3. Check startup and open the app:

   ```sh
   docker compose ps
   docker compose logs -f api web
   ```

   The web app is at [http://localhost:3000](http://localhost:3000), and the
   API health check is at
   [http://localhost:8080/api/health](http://localhost:8080/api/health).

Stop the stack with `docker compose down`; PostgreSQL data remains in its
Compose volume. To use a deployed API, set `NEXT_PUBLIC_API_BASE_URL` to the
browser-accessible API origin and `API_BASE_URL` to the origin reachable from
the web container. `NEXT_PUBLIC_API_BASE_URL` is embedded in the web build, so
rebuild the web image after changing it.

The published ports default to `3000` (web), `8080` (API), `5432` (PostgreSQL),
and `6379` (Redis). If a port is already in use, change the corresponding
`*_HOST_PORT` value in `.env`; `pnpm db:up` continues to start only PostgreSQL
and Redis.

## Deploy on Render

Use the repository's [render.yaml](render.yaml) as a Render Blueprint. It
defines the API, web app, PostgreSQL, and Redis services and pins Node.js and
pnpm versions. The root [.node-version](.node-version) also pins Node for
services that are not yet Blueprint-managed. After syncing the Blueprint, set
the prompted values:

- API `ALLOWED_ORIGINS`: the deployed web origin, such as
  `https://krikbuzz-web.onrender.com`.
- Web `API_BASE_URL` and `NEXT_PUBLIC_API_BASE_URL`: the deployed API origin,
  such as `https://krikbuzz-api.onrender.com`. Set the public URL before the
  web build because it is embedded in browser code.
- API `LLM_API_KEY`: optional; required for model-backed moderation.

If a Render build log still says it is running the command `pnpm` by itself,
the service has not applied the Blueprint's build command. Sync the Blueprint
or update that service's Build Command from `render.yaml`.

## Useful commands

| Command                             | Purpose                                  |
| ----------------------------------- | ---------------------------------------- |
| `pnpm db:up`                        | Start local PostgreSQL and Redis         |
| `pnpm db:down`                      | Stop the Compose services                |
| `docker compose up --build -d`      | Build and start the full Docker stack    |
| `docker compose down`               | Stop the Docker stack                    |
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
