// File-backed state for one workspace: the active account (tokens sealed),
// a short switch history, and the n8n webhook deliveries. Live mode uses one
// workspace next to TOKEN_STORE_PATH; demo mode uses one per visitor.
import { promises as fs } from "node:fs";
import path from "node:path";
import { openJson, sealJson } from "./crypto.js";

export const HISTORY_LIMIT = 20;
export const DELIVERY_LIMIT = 10;

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJson(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  await fs.rename(tmp, file);
}

/**
 * paths: { active, history, deliveries }; getKey: () => Buffer (throws when unavailable).
 */
export function createState({ paths, getKey }) {
  async function readRaw() {
    return readJson(paths.active, null);
  }

  return {
    readRaw,

    async readActive() {
      const raw = await readRaw();
      if (!raw) return null;
      const { sealedTokens, ...profile } = raw;
      if (sealedTokens) return { ...profile, tokens: openJson(sealedTokens, getKey(), profile.email) };
      return raw; // legacy plain-text record: re-sealed on next write
    },

    async writeActive(record) {
      const { tokens, ...profile } = record;
      const sealedTokens = sealJson(tokens || {}, getKey(), profile.email);
      await writeJson(paths.active, { ...profile, sealedTokens });
    },

    async clearActive() {
      await fs.unlink(paths.active).catch(() => {});
    },

    async readHistory() {
      const list = await readJson(paths.history, []);
      return Array.isArray(list) ? list : [];
    },

    async appendHistory(entry) {
      const list = [{ at: new Date().toISOString(), ...entry }, ...(await this.readHistory())].slice(0, HISTORY_LIMIT);
      await writeJson(paths.history, list);
      return list;
    },

    async readDeliveries() {
      const list = await readJson(paths.deliveries, []);
      return Array.isArray(list) ? list : [];
    },

    async appendDelivery(delivery) {
      const list = [delivery, ...(await this.readDeliveries())].slice(0, DELIVERY_LIMIT);
      await writeJson(paths.deliveries, list);
      return list;
    },

    async seed({ active, history = [], deliveries = [] }) {
      if (active) await this.writeActive(active);
      await writeJson(paths.history, history.slice(0, HISTORY_LIMIT));
      await writeJson(paths.deliveries, deliveries.slice(0, DELIVERY_LIMIT));
    },
  };
}
