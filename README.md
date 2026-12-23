
# gauth

Use gauth to switch the Google account behind your n8n workflows. Sign in through the browser and gauth stores the active account's OAuth tokens. If you connect n8n, gauth also updates the Google credential used by your workflow nodes.

Only one Google account can be active at a time. Switching accounts replaces the local record. Workflows that share the updated n8n credential will use the new identity.

## Set up Google sign-in

```sh
cp .env.example .env.local
npm install
```

Edit `.env.local` before starting Next.js.

1. Set `APP_BASE_URL` to `http://localhost:8090`.
2. Register `http://localhost:8090/api/auth/callback` as an authorized redirect URI on the Google OAuth web client. Copy that exact URI into `GOOGLE_REDIRECT_URI`.
3. Fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Set `TOKEN_STORE_PATH` to a writable file outside the repository. A short switch history (who connected or disconnected, when, and whether n8n took the credential; no tokens) is kept beside it in `switch-history.json`, or at `HISTORY_PATH`.
4. Replace the example `TOKEN_API_SECRET` with a long random secret or leave it empty to disable `GET /api/token`.

Run `npm run dev`, open <http://localhost:8090> and sign in. Check `GET /api/status` to confirm the active account without exposing tokens.

## Connect n8n

Set `N8N_API_URL` and `N8N_API_KEY`. Supply `N8N_CRED_ID` to update an existing credential. Leave it blank to create one on first successful sign-in.

Keep gauth on a private network. The token file holds live Google credentials. For Docker, mount persistent storage at `/data` and use the default token path.
