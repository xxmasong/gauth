# Plan
- `lib/events.js`: `buildEvent(kind, account, previous, credential)` pure function.
- `lib/webhook.js`: `deliver(event)` real POST with 5 s timeout; `simulate(event)` for demo.
- Docs workflow: Webhook -> IF event type -> Set message -> Respond to Webhook.
