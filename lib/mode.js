// Demo mode never talks to Google: simulated accounts, simulated n8n webhook.
// It is on when GAUTH_MODE=demo, or when GAUTH_MODE is unset and no Google
// OAuth client is configured. GAUTH_MODE=live forces the real flow.
export function isDemo(env = process.env) {
  const mode = (env.GAUTH_MODE || "").toLowerCase();
  if (mode === "demo") return true;
  if (mode === "live") return false;
  return !env.GOOGLE_CLIENT_ID;
}
