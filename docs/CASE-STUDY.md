# Case study: gauth

## Context

n8n workflows that touch Google Drive, Sheets, Gmail and Calendar are tied to one OAuth credential. When the same workflows have to run as a different Google account, say a shared operations inbox instead of a personal one, the usual fix is to open the credential, re-authorise, and check that every workflow still points at the right one. gauth turns that into one step.

## What it does

gauth holds exactly one active Google account. Signing in with a different account replaces it. On each change it does three things: writes the new tokens into a single n8n "Google OAuth2 API" credential through n8n's REST API, posts a small JSON event to an n8n Webhook node, and adds a line to a switch history. Workflows that share the credential follow the switch without being edited. HTTP Request nodes that need a raw access token can ask `/api/token`, which refreshes it when it is about to expire.

## The decisions that mattered

**Tokens are sealed, not just stored.** The first version wrote tokens to a JSON file with 0600 permissions. That protects against other users on the box but not against a leaked backup or a mounted volume ending up somewhere it should not. Tokens are now sealed with AES-256-GCM using a key that only exists in the environment. The account's email is bound into the seal as authenticated data, so a sealed blob cannot be pasted into another account's record. Without a valid key, live mode refuses to write at all, which turns a silent misconfiguration into a visible error on the dashboard. Old plain-text files still load and get sealed on the next write, so upgrading does not lock anyone out.

**The webhook never carries tokens.** It would have been easy to push the new token to n8n in the event. Instead the event only names who is active now and who was before. n8n gets tokens from its own credential or from the authenticated token endpoint. A logged webhook body is then harmless.

**Files instead of a database.** There is one active account and a history capped at 20 entries. A Docker volume is enough, and it keeps the service a single container. The trade-off is that it cannot run as several replicas, which this job does not need.

**Plain forms and redirects.** Every action is an HTML form posting to a route handler that answers with a relative 303 redirect. The app sits behind a small front door that proxies signed-in requests, and relative redirects stay correct whatever host header arrives. It also means every button works with JavaScript turned off; the only client code is a busy indicator, local time formatting and the theme toggle.

## Making it reviewable

A public demo of an OAuth tool has a problem: it must not ask strangers for their Google accounts, and it must not hold real tokens. The demo mode solves that without a second code path for the interesting parts. Each visitor gets a random workspace id in a cookie and their own folder, seeded with fictional accounts and a few days of history. "Sign in with Google" becomes an account chooser listing four fictional accounts. Choosing one stores fake tokens, sealed by the same code that seals real ones, and records a simulated n8n delivery whose payload is built by the same function the live webhook uses. The dashboard shows the sealed value exactly as it sits on disk next to the masked tokens, so the encryption claim can be checked by looking rather than by trusting a README. Workspaces are capped at 300 and the oldest are removed first.

## Testing

The core logic has unit tests on Node's built-in test runner: the cipher (round trip, wrong key, tampering, account binding, key parsing), the store (no plaintext tokens on disk, refusing to write without a key, legacy migration, history cap) and the demo flow (seeding, connect, switch, disconnect, reset, the workspace cap and token-free events). CI runs lint, tests, the production build and a Docker build on every push.

## What I would do next

Keep several accounts sealed side by side so switching back does not need a new consent screen, add a key rotation command that re-seals the file, and sign webhook payloads with an HMAC instead of a shared header secret.
