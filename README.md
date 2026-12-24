# gauth

**Live demo: [gauth.xenitsystems.com/demo](https://gauth.xenitsystems.com/demo)** (one click, no sign-up; fictional accounts, nothing talks to Google)

![gauth dashboard: active account, n8n notification, sealed tokens and switch history](docs/screenshot.png)

## The problem

n8n's Google nodes are tied to one OAuth credential. When the same workflows need to run as a different Google account (a shared ops inbox, a personal account, another Workspace), you end up re-authorising credentials by hand in every workflow and hoping nothing still points at the old one.

gauth keeps one active Google account. Switching it updates the n8n credential the workflows share, tells n8n through a webhook, and keeps a history of who was active when.

## Features

- Connect, switch and disconnect the active Google account; one account active at a time.
- Pushes the active tokens into one n8n "Google OAuth2 API" credential through the n8n REST API.
- Posts a switch event to an n8n Webhook node (`account.connected`, `account.switched`, `account.disconnected`), never with tokens. Example workflow in [`docs/n8n-switch-alert.workflow.json`](docs/n8n-switch-alert.workflow.json).
- `GET /api/token` hands n8n HTTP Request nodes a fresh access token, refreshed automatically, behind a shared secret compared in constant time.
- Tokens encrypted at rest with AES-256-GCM, key from the environment.
- Switch history and webhook delivery log on the dashboard.
- Demo mode: per-visitor workspaces seeded with fictional accounts and a simulated n8n reply.
- Dark and light themes, works from 390 px phones up, installable (PWA) with an offline app shell.

## Architecture

```mermaid
flowchart LR
  U[Browser] -->|"/demo, sign-in"| FD[Front door<br/>site/server.mjs]
  FD -->|signed-in requests| APP[Next.js app<br/>pages + route handlers]
  APP -->|live mode| G[Google OAuth]
  APP --> ST[(State files<br/>sealed tokens, history,<br/>deliveries)]
  APP -->|REST API| N8C[n8n credential]
  APP -->|POST event| N8W[n8n Webhook node]
  APP -.->|demo mode| SIM[Simulated accounts<br/>+ simulated webhook]
```

- `lib/crypto.js`: seal/open with AES-256-GCM.
- `lib/state.js`: one state shape (active account, history, deliveries) with a file backend.
- `lib/store.js`: live workspace next to `TOKEN_STORE_PATH`. `lib/demo.js`: one workspace per visitor.
- `lib/events.js`, `lib/webhook.js`: the switch event and its delivery (real or simulated).
- `lib/google.js`, `lib/n8n.js`: OAuth exchange/refresh and the n8n credential push.
- `middleware.js`: gives each visitor a random demo workspace id.
- Pages use plain HTML forms posting to route handlers that answer with relative 303 redirects, so every action works without JavaScript and behind the proxy.

## Token storage security

- On disk the token file holds the profile (email, name) in clear and the tokens as `sealedTokens: "v1.<iv>.<tag>.<ciphertext>"`.
- Cipher: AES-256-GCM with a fresh 12-byte IV per write. The account email is the additional authenticated data, so a sealed blob copied into another account's record will not open.
- Key: `GAUTH_ENCRYPTION_KEY`, 32 bytes as hex or base64 (`openssl rand -base64 32`). It lives only in the environment. In live mode gauth refuses to store tokens without a valid key.
- A wrong key or an edited file fails to decrypt (GCM tag check) instead of returning garbage.
- Files are written with mode 0600 through a temp file and rename.
- Records written by older versions in plain text still load and are sealed on the next write.
- The webhook payload and `/api/status` never contain tokens. `/api/token` is off unless `TOKEN_API_SECRET` is set, and off in demo mode.
- What it does not protect against: anyone who can read the process environment has the key. Keep gauth on a private network and rotate the key by disconnecting, changing the key and signing in again.

## Demo mode vs live mode

| | Demo | Live |
| --- | --- | --- |
| Turned on by | `GAUTH_MODE=demo`, or no `GOOGLE_CLIENT_ID` | `GAUTH_MODE=live` (or a client id set) |
| Accounts | 4 fictional accounts on `*.example` | Your Google accounts via OAuth |
| Tokens | Fake strings, sealed the same way | Real, sealed with `GAUTH_ENCRYPTION_KEY` |
| n8n | Simulated webhook reply | Credential push + `N8N_WEBHOOK_URL` |
| State | One folder per visitor in `DEMO_DIR`, capped at 300 | Next to `TOKEN_STORE_PATH` |

## Key decisions and trade-offs

- **Files, not a database.** One active account and a 20-entry history do not need one; a Docker volume is enough. The cost is no multi-instance deployment.
- **One active account.** Matches how n8n credentials are shared; per-workflow accounts would mean one credential each and are out of scope.
- **Forms and redirects over client fetches.** Fewer moving parts and nothing breaks if a script fails; the cost is a full page load per action.
- **Same event shape in demo and live.** The demo shows exactly what an n8n workflow receives.

## What's next

- Several saved accounts with one-click switching without re-consent (needs encrypted multi-record storage).
- Key rotation command that re-seals the file under a new key.
- Signed webhook payloads (HMAC) instead of a shared header secret.

## Running locally

```sh
npm ci
npm run dev            # demo mode: no env needed, open http://localhost:8090
```

Live mode:

```sh
cp .env.example .env.local
```

1. Set `GAUTH_MODE=live` and `GAUTH_ENCRYPTION_KEY` (`openssl rand -base64 32`).
2. Register `http://localhost:8090/api/auth/callback` as an authorised redirect URI on a Google OAuth web client and copy it into `GOOGLE_REDIRECT_URI`. Fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
3. Set `TOKEN_STORE_PATH` to a writable file outside the repo.
4. Optional: `TOKEN_API_SECRET`, the `N8N_*` variables ([docs/n8n.md](docs/n8n.md)).

Docker: `docker build -t gauth .` and mount a volume at `/data`.

## Tests

```sh
npm test               # node:test, no extra dependencies
npm run lint
npm run build
```

Tests cover the cipher (round trip, wrong key, tampering, account binding, key parsing), the store (no plaintext on disk, refusing to write without a key, legacy migration, history cap) and the demo flow (seeding, switch, disconnect, reset, workspace cap, token-free events). CI runs lint, tests, build and a Docker build on every push.

Specs for each feature are in [`specs/`](specs/).
