// The event gauth sends to n8n when the active account changes. It never
// carries tokens: n8n reads fresh tokens from its own credential or /api/token.
export const EVENT_TYPES = ["account.connected", "account.switched", "account.disconnected"];

const person = (a) => (a ? { email: a.email, name: a.name || null } : null);

export function eventType(action, previous) {
  if (action === "disconnected") return "account.disconnected";
  return previous ? "account.switched" : "account.connected";
}

export function buildEvent({ action, account, previous, credential, demo = false, at = new Date().toISOString() }) {
  return {
    event: eventType(action, previous && previous.email !== account?.email ? previous : null),
    at,
    source: "gauth",
    demo,
    account: action === "disconnected" ? null : person(account),
    previous: person(action === "disconnected" ? account : previous),
    n8nCredential: credential || null,
  };
}
