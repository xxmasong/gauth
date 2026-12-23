// Simple file-backed token store for the single ACTIVE Google account.
// One account active at a time: login overwrites, logout clears.
// Persisted to a Docker volume path (TOKEN_STORE_PATH) so it survives redeploys.
import { promises as fs } from "fs";
import path from "path";

const STORE_PATH = process.env.TOKEN_STORE_PATH || "/data/active-account.json";

export async function readActive() {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function writeActive(record) {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(record, null, 2), { mode: 0o600 });
}

export async function clearActive() {
  try {
    await fs.unlink(STORE_PATH);
  } catch {
    /* already absent */
  }
}

// Switch history: who was connected or disconnected, when, and whether n8n
// took the new credential. Kept next to the token file, newest first, capped.
// It holds no tokens, only what the page shows.
const HISTORY_PATH = process.env.HISTORY_PATH || path.join(path.dirname(STORE_PATH), "switch-history.json");
const HISTORY_LIMIT = 20;

export async function readHistory() {
  try {
    const list = JSON.parse(await fs.readFile(HISTORY_PATH, "utf8"));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function appendHistory(entry) {
  const list = [{ at: new Date().toISOString(), ...entry }, ...(await readHistory())].slice(0, HISTORY_LIMIT);
  await fs.mkdir(path.dirname(HISTORY_PATH), { recursive: true });
  await fs.writeFile(HISTORY_PATH, JSON.stringify(list, null, 2), { mode: 0o600 });
}

/** Reduces an n8n push result to one word for the history. */
export function n8nOutcome(result) {
  if (!result || result.skipped) return "not configured";
  if (!result.ok) return "failed";
  return result.created ? "created" : "updated";
}
