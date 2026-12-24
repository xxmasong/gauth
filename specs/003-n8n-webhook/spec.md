# 003 n8n switch webhook

## User stories
- As an n8n user, a workflow of mine is told whenever the active Google account changes.

## Acceptance criteria
- On connect, switch and disconnect, gauth POSTs a JSON event (no tokens) to `N8N_WEBHOOK_URL` when set, with an optional `X-Gauth-Secret` header.
- The event shape is the same in demo mode, where the delivery is simulated and shown on the dashboard.
- `docs/n8n-switch-alert.workflow.json` is an importable example workflow that receives the event.
