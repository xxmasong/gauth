# Wiring gauth to n8n

gauth talks to n8n in two ways. Use either or both.

## 1. Credential push (n8n REST API)

Set `N8N_API_URL` (ending in `/api/v1`) and `N8N_API_KEY`. On every sign-in gauth writes the active
account's tokens into one "Google OAuth2 API" credential (`N8N_CRED_ID`, or one it creates and remembers).
Point your Google nodes at that credential and they follow the switch.

## 2. Switch webhook

Set `N8N_WEBHOOK_URL` to the production URL of an n8n Webhook node, and optionally `N8N_WEBHOOK_SECRET`.
On connect, switch and disconnect gauth POSTs:

```json
{
  "event": "account.switched",
  "at": "2026-12-24T03:10:00.000Z",
  "source": "gauth",
  "demo": false,
  "account": { "email": "new@company.example", "name": "New" },
  "previous": { "email": "old@company.example", "name": "Old" },
  "n8nCredential": { "id": "7", "outcome": "updated" }
}
```

`event` is one of `account.connected`, `account.switched`, `account.disconnected`. On disconnect
`account` is `null` and `previous` holds the account that left. The secret, when set, is sent as
`X-Gauth-Secret`. Tokens are never in the payload.

## Example workflow

[`n8n-switch-alert.workflow.json`](n8n-switch-alert.workflow.json): import it with
*Workflows → Import from file*. It checks the secret against the `GAUTH_WEBHOOK_SECRET` environment
variable on the n8n side (needs `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`, or type the secret into the node), builds a one-line message and answers gauth with it. Add a Slack, email or
Telegram node after **Build message** to send the alert somewhere.

The demo at gauth.xenitsystems.com simulates this exact workflow's reply.
