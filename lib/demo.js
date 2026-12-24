// Demo workspaces: fictional accounts, fake tokens, a simulated n8n webhook.
// Nothing here talks to Google or stores a real credential.
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { parseKey } from "./crypto.js";
import { createState } from "./state.js";
import { buildEvent } from "./events.js";
import { simulate } from "./webhook.js";
import { GOOGLE_SCOPES } from "./scopes.js";

export const DEMO_ACCOUNTS = [
  { email: "ops@northwind-demo.example", name: "Northwind Ops", hue: 162 },
  { email: "maria.santos@demo.example", name: "Maria Santos", hue: 28 },
  { email: "finance@larkspur-demo.example", name: "Larkspur Finance", hue: 262 },
  { email: "jun.ito@demo.example", name: "Jun Ito", hue: 210 },
];

export const MAX_WORKSPACES = 300;

const processKey = randomBytes(32);
export function demoKey(env = process.env) {
  return env.GAUTH_ENCRYPTION_KEY ? parseKey(env.GAUTH_ENCRYPTION_KEY) : processKey;
}

export function demoDir(env = process.env) {
  return env.DEMO_DIR || path.join(process.cwd(), ".data", "demo");
}

export function validId(id) {
  return typeof id === "string" && /^[a-f0-9]{32}$/.test(id);
}

export function findAccount(email) {
  return DEMO_ACCOUNTS.find((a) => a.email === email) || null;
}

function fakeTokens(now = Date.now()) {
  return {
    access_token: `ya29.demo-${randomBytes(18).toString("base64url")}`,
    refresh_token: `1//demo-${randomBytes(24).toString("base64url")}`,
    token_type: "Bearer",
    scope: GOOGLE_SCOPES.join(" "),
    expiry_date: now + 3600e3,
  };
}

function record(account, at, credentialId = "demo-cred-7") {
  return {
    email: account.email,
    name: account.name,
    hue: account.hue,
    tokens: fakeTokens(Date.parse(at)),
    connectedAt: at,
    n8nCredentialId: credentialId,
  };
}

export function workspace(id, env = process.env) {
  if (!validId(id)) throw new Error("invalid demo id");
  const dir = path.join(demoDir(env), id);
  const state = createState({
    paths: {
      active: path.join(dir, "active-account.json"),
      history: path.join(dir, "switch-history.json"),
      deliveries: path.join(dir, "webhook-deliveries.json"),
    },
    getKey: () => demoKey(env),
  });
  return { dir, state };
}

/** Seeded history: a few days of realistic switching between the fictional accounts. */
export function seedData(now = Date.now()) {
  const ago = (h) => new Date(now - h * 3600e3).toISOString();
  const [ops, maria, finance] = DEMO_ACCOUNTS;
  const steps = [
    { h: 74, action: "connected", account: maria, previous: null },
    { h: 51, action: "connected", account: finance, previous: maria },
    { h: 27, action: "disconnected", account: finance },
    { h: 26, action: "connected", account: maria, previous: null },
    { h: 3, action: "connected", account: ops, previous: maria },
  ];
  const history = [];
  const deliveries = [];
  for (const s of steps) {
    const at = ago(s.h);
    const credential = { id: "demo-cred-7", outcome: s.action === "disconnected" ? "unchanged" : "updated" };
    const event = buildEvent({ action: s.action, account: s.account, previous: s.previous, credential, demo: true, at });
    history.unshift({ at, action: s.action, email: s.account.email, name: s.account.name, n8n: credential.outcome, event: event.event });
    deliveries.unshift({ ...simulate(event), ms: 60 });
  }
  return { active: record(ops, ago(3)), history, deliveries };
}

async function prune(env) {
  const root = demoDir(env);
  const names = await fs.readdir(root).catch(() => []);
  if (names.length <= MAX_WORKSPACES) return;
  const stats = await Promise.all(
    names.map(async (n) => ({ n, t: (await fs.stat(path.join(root, n)).catch(() => ({ mtimeMs: 0 }))).mtimeMs })),
  );
  stats.sort((a, b) => a.t - b.t);
  for (const { n } of stats.slice(0, names.length - MAX_WORKSPACES)) {
    await fs.rm(path.join(root, n), { recursive: true, force: true });
  }
}

/** Opens a visitor's workspace, seeding it on first visit (or after a key change). */
export async function openWorkspace(id, env = process.env) {
  const ws = workspace(id, env);
  const exists = await fs.stat(ws.dir).then(() => true, () => false);
  let fresh = !exists;
  if (exists) {
    try {
      await ws.state.readActive();
    } catch {
      fresh = true; // sealed with an older process key: start over
    }
  }
  if (fresh) {
    await fs.rm(ws.dir, { recursive: true, force: true });
    await ws.state.seed(seedData());
    await prune(env);
  }
  return ws;
}

export async function resetWorkspace(id, env = process.env) {
  const ws = workspace(id, env);
  await fs.rm(ws.dir, { recursive: true, force: true });
  return openWorkspace(id, env);
}

export async function connectDemo(id, email, env = process.env) {
  const account = findAccount(email);
  if (!account) throw new Error("unknown demo account");
  const { state } = await openWorkspace(id, env);
  const previous = await state.readActive();
  if (previous?.email === account.email) return { unchanged: true, account };
  const at = new Date().toISOString();
  await state.writeActive(record(account, at, previous?.n8nCredentialId || "demo-cred-7"));
  const credential = { id: previous?.n8nCredentialId || "demo-cred-7", outcome: "updated" };
  const event = buildEvent({ action: "connected", account, previous, credential, demo: true, at });
  await state.appendHistory({ at, action: "connected", email: account.email, name: account.name, n8n: credential.outcome, event: event.event });
  await state.appendDelivery(simulate(event));
  return { account, event };
}

export async function disconnectDemo(id, env = process.env) {
  const { state } = await openWorkspace(id, env);
  const previous = await state.readActive();
  if (!previous) return { unchanged: true };
  await state.clearActive();
  const at = new Date().toISOString();
  const credential = { id: previous.n8nCredentialId || null, outcome: "unchanged" };
  const event = buildEvent({ action: "disconnected", account: previous, credential, demo: true, at });
  await state.appendHistory({ at, action: "disconnected", email: previous.email, name: previous.name, n8n: credential.outcome, event: event.event });
  await state.appendDelivery(simulate(event));
  return { event };
}
