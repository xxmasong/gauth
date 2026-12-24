import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { DEMO_ACCOUNTS, connectDemo, disconnectDemo, openWorkspace, resetWorkspace, validId, MAX_WORKSPACES } from "../lib/demo.js";
import { isDemo } from "../lib/mode.js";
import { buildEvent } from "../lib/events.js";
import { deliver } from "../lib/webhook.js";

const newId = () => randomBytes(16).toString("hex");
const envFor = async () => ({ DEMO_DIR: await mkdtemp(path.join(tmpdir(), "gauth-demo-")) });

test("mode detection", () => {
  assert.equal(isDemo({}), true);
  assert.equal(isDemo({ GOOGLE_CLIENT_ID: "x" }), false);
  assert.equal(isDemo({ GOOGLE_CLIENT_ID: "x", GAUTH_MODE: "demo" }), true);
  assert.equal(isDemo({ GAUTH_MODE: "live" }), false);
});

test("a new workspace is seeded, never empty", async () => {
  const env = await envFor();
  const { state } = await openWorkspace(newId(), env);
  const active = await state.readActive();
  assert.ok(DEMO_ACCOUNTS.some((a) => a.email === active.email));
  assert.ok((await state.readHistory()).length >= 4);
  assert.ok((await state.readDeliveries()).length >= 4);
});

test("switch, then disconnect: history and webhook follow", async () => {
  const env = await envFor();
  const id = newId();
  const target = DEMO_ACCOUNTS[3];
  const sw = await connectDemo(id, target.email, env);
  assert.equal(sw.event.event, "account.switched");
  assert.equal(sw.event.account.email, target.email);

  const again = await connectDemo(id, target.email, env);
  assert.equal(again.unchanged, true);

  const off = await disconnectDemo(id, env);
  assert.equal(off.event.event, "account.disconnected");
  assert.equal(off.event.account, null);
  assert.equal(off.event.previous.email, target.email);

  const { state } = await openWorkspace(id, env);
  assert.equal(await state.readActive(), null);
  const [last, prev] = await state.readHistory();
  assert.equal(last.action, "disconnected");
  assert.equal(prev.event, "account.switched");
  const [delivery] = await state.readDeliveries();
  assert.equal(delivery.simulated, true);
  assert.equal(delivery.status, 200);

  const on = await connectDemo(id, DEMO_ACCOUNTS[0].email, env);
  assert.equal(on.event.event, "account.connected");
});

test("demo tokens are fake and sealed on disk", async () => {
  const env = await envFor();
  const id = newId();
  await openWorkspace(id, env);
  const disk = await readFile(path.join(env.DEMO_DIR, id, "active-account.json"), "utf8");
  assert.ok(!disk.includes("ya29"));
  assert.match(JSON.parse(disk).sealedTokens, /^v1\./);
});

test("unknown accounts and bad ids are refused", async () => {
  const env = await envFor();
  await assert.rejects(connectDemo(newId(), "real.person@gmail.com", env), /unknown/);
  assert.equal(validId("../../etc"), false);
  await assert.rejects(openWorkspace("../x", env), /invalid/);
});

test("reset restores the seed", async () => {
  const env = await envFor();
  const id = newId();
  await disconnectDemo(id, env);
  const { state } = await resetWorkspace(id, env);
  assert.ok(await state.readActive());
});

test("workspace count is capped", async () => {
  const env = await envFor();
  for (let i = 0; i < MAX_WORKSPACES + 3; i++) await openWorkspace(newId(), env);
  assert.ok((await readdir(env.DEMO_DIR)).length <= MAX_WORKSPACES);
});

test("webhook events never carry tokens", () => {
  const ev = buildEvent({ action: "connected", account: { email: "a@x.test", name: "A", tokens: { access_token: "t" } }, previous: null });
  assert.equal(ev.event, "account.connected");
  assert.ok(!JSON.stringify(ev).includes("access_token"));
});

test("real delivery is skipped without a URL", async () => {
  const d = await deliver({ event: "account.connected" }, {});
  assert.equal(d.skipped, true);
});
