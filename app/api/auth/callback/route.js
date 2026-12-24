import { exchangeAndStore } from "../../../../lib/google.js";
import { pushToN8n } from "../../../../lib/n8n.js";
import { appendDelivery, appendHistory, n8nOutcome, readActive } from "../../../../lib/store.js";
import { buildEvent } from "../../../../lib/events.js";
import { deliver } from "../../../../lib/webhook.js";
import { isDemo } from "../../../../lib/mode.js";
import { seeOther } from "../../../../lib/http.js";

export const dynamic = "force-dynamic";

export async function GET(req) {
  if (isDemo()) return seeOther("/connect");
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = req.cookies.get("oauth_state")?.value;

  if (!code) return seeOther("/?error=oauth");
  if (!state || !cookieState || state !== cookieState) return seeOther("/?error=state");

  try {
    const previous = await readActive().catch(() => null);
    const record = await exchangeAndStore(code);
    const n8nResult = await pushToN8n(record);
    const outcome = n8nOutcome(n8nResult);
    const event = buildEvent({
      action: "connected",
      account: record,
      previous,
      credential: { id: record.n8nCredentialId || process.env.N8N_CRED_ID || null, outcome },
    });
    await appendHistory({ action: "connected", email: record.email, name: record.name, n8n: outcome, event: event.event });
    const delivery = await deliver(event);
    if (!delivery.skipped) await appendDelivery(delivery);
    const res = seeOther(`/?notice=${event.event === "account.switched" ? "switched" : "connected"}`);
    res.headers.append("set-cookie", "oauth_state=; Path=/; Max-Age=0");
    return res;
  } catch (e) {
    console.error("oauth callback failed:", e.message);
    return seeOther(/GAUTH_ENCRYPTION_KEY/.test(e.message) ? "/?error=key" : "/?error=oauth");
  }
}
