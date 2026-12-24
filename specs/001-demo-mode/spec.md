# 001 Demo mode

## User stories
- As a reviewer, I open /demo and land on a seeded account switcher (one active account, a switch history, n8n deliveries) without any credentials.
- As a reviewer, I can connect, switch and disconnect simulated Google accounts and watch the history and the n8n notification update.
- As an operator, I can run the real Google OAuth flow by setting env config; the public demo never talks to Google.

## Acceptance criteria
- Demo mode is on when `GAUTH_MODE=demo`, or when `GAUTH_MODE` is unset and no `GOOGLE_CLIENT_ID` is configured.
- In demo mode, `/api/auth/login` and `/api/auth/callback` never reach Google; the account chooser lists fictional accounts only.
- Each visitor gets their own demo state (cookie id), seeded on first visit, resettable with one button.
- Connect, switch and disconnect each add a history entry and a simulated n8n webhook delivery with the same payload real mode sends.
- Empty state (no active account), success notices and error notices are shown.
- Works at 390, 820 and 1440 wide with no horizontal page scroll; dark and light themes.
