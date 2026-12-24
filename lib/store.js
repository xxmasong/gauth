// Live-mode store for the single ACTIVE Google account. One account is active
// at a time: login overwrites, logout clears. Tokens are sealed with
// AES-256-GCM (see crypto.js) using GAUTH_ENCRYPTION_KEY; without a valid key
// nothing is written. Files live next to TOKEN_STORE_PATH (a Docker volume).
import path from "node:path";
import { parseKey } from "./crypto.js";
import { createState } from "./state.js";

export function liveState(env = process.env) {
  const active = env.TOKEN_STORE_PATH || "/data/active-account.json";
  const dir = path.dirname(active);
  return createState({
    paths: {
      active,
      history: env.HISTORY_PATH || path.join(dir, "switch-history.json"),
      deliveries: path.join(dir, "webhook-deliveries.json"),
    },
    getKey: () => parseKey(env.GAUTH_ENCRYPTION_KEY),
  });
}

export const readActive = () => liveState().readActive();
export const writeActive = (record) => liveState().writeActive(record);
export const clearActive = () => liveState().clearActive();
export const readHistory = () => liveState().readHistory();
export const appendHistory = (entry) => liveState().appendHistory(entry);
export const appendDelivery = (d) => liveState().appendDelivery(d);

/** Reduces an n8n push result to one word for the history. */
export function n8nOutcome(result) {
  if (!result || result.skipped) return "not configured";
  if (!result.ok) return "failed";
  return result.created ? "created" : "updated";
}
