// Delivers a switch event to an n8n Webhook node (N8N_WEBHOOK_URL), or
// simulates the delivery in demo mode. Returns a record for the dashboard.
export async function deliver(event, env = process.env) {
  const url = env.N8N_WEBHOOK_URL;
  const base = { at: new Date().toISOString(), event, simulated: false };
  if (!url) return { ...base, skipped: true, note: "N8N_WEBHOOK_URL not set" };
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(env.N8N_WEBHOOK_SECRET ? { "x-gauth-secret": env.N8N_WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(5000),
    });
    return { ...base, target: new URL(url).host, status: res.status, ok: res.ok, ms: Date.now() - started };
  } catch (e) {
    return { ...base, target: safeHost(url), ok: false, error: String(e.message || e).slice(0, 160), ms: Date.now() - started };
  }
}

function safeHost(url) {
  try {
    return new URL(url).host;
  } catch {
    return "invalid url";
  }
}

const WORKFLOW_BY_EVENT = {
  "account.connected": "Google account alert",
  "account.switched": "Google account alert",
  "account.disconnected": "Google account alert",
};

/** Demo: what n8n would have answered. Deterministic apart from timing. */
export function simulate(event) {
  return {
    at: event.at,
    event,
    simulated: true,
    target: "n8n.demo.internal/webhook/gauth-switch",
    status: 200,
    ok: true,
    ms: 40 + Math.floor(Math.random() * 80),
    response: {
      workflow: WORKFLOW_BY_EVENT[event.event],
      message:
        event.event === "account.disconnected"
          ? `No Google account is active; workflows using it will pause.`
          : `Workflows now run as ${event.account.email}.`,
    },
  };
}
