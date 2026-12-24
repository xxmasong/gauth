import { appendDelivery, appendHistory, clearActive, readActive } from "../../../../lib/store.js";
import { buildEvent } from "../../../../lib/events.js";
import { deliver } from "../../../../lib/webhook.js";
import { isDemo } from "../../../../lib/mode.js";
import { seeOther } from "../../../../lib/http.js";

export const dynamic = "force-dynamic";

async function logout() {
  const previous = await readActive().catch(() => null);
  await clearActive();
  if (!previous) return seeOther("/");
  const event = buildEvent({
    action: "disconnected",
    account: previous,
    credential: { id: previous.n8nCredentialId || null, outcome: "unchanged" },
  });
  await appendHistory({ action: "disconnected", email: previous.email, name: previous.name, n8n: "unchanged", event: event.event });
  const delivery = await deliver(event);
  if (!delivery.skipped) await appendDelivery(delivery);
  return seeOther("/?notice=disconnected");
}

export async function POST() {
  if (isDemo()) return seeOther("/api/demo/disconnect");
  return logout();
}

// Kept for old bookmarks; the page uses POST.
export async function GET() {
  if (isDemo()) return seeOther("/");
  return logout();
}
