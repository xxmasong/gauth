import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { liveState, n8nOutcome } from "../lib/store.js";
import { HISTORY_LIMIT } from "../lib/state.js";

async function env() {
  const dir = await mkdtemp(path.join(tmpdir(), "gauth-"));
  return { TOKEN_STORE_PATH: path.join(dir, "active.json"), GAUTH_ENCRYPTION_KEY: randomBytes(32).toString("base64") };
}
const tokens = { access_token: "ya29.SECRET-ACCESS", refresh_token: "1//SECRET-REFRESH", expiry_date: 1 };

test("tokens are sealed on disk and read back", async () => {
  const e = await env();
  const s = liveState(e);
  await s.writeActive({ email: "a@x.test", name: "A", tokens });
  const disk = await readFile(e.TOKEN_STORE_PATH, "utf8");
  assert.ok(!disk.includes("SECRET"), "no plaintext token on disk");
  assert.match(JSON.parse(disk).sealedTokens, /^v1\./);
  assert.deepEqual((await s.readActive()).tokens, tokens);
});

test("live store refuses to write without a key", async () => {
  const e = await env();
  delete e.GAUTH_ENCRYPTION_KEY;
  await assert.rejects(liveState(e).writeActive({ email: "a@x.test", tokens }), /GAUTH_ENCRYPTION_KEY/);
});

test("a different key cannot read the file", async () => {
  const e = await env();
  await liveState(e).writeActive({ email: "a@x.test", tokens });
  await assert.rejects(liveState({ ...e, GAUTH_ENCRYPTION_KEY: randomBytes(32).toString("hex") }).readActive());
});

test("legacy plaintext record loads, then is sealed on write", async () => {
  const e = await env();
  await writeFile(e.TOKEN_STORE_PATH, JSON.stringify({ email: "a@x.test", tokens }));
  const s = liveState(e);
  const rec = await s.readActive();
  assert.equal(rec.tokens.access_token, tokens.access_token);
  await s.writeActive(rec);
  assert.ok(!(await readFile(e.TOKEN_STORE_PATH, "utf8")).includes("SECRET"));
});

test("history is newest first and capped", async () => {
  const s = liveState(await env());
  for (let i = 0; i < HISTORY_LIMIT + 5; i++) await s.appendHistory({ action: "connected", email: `u${i}@x.test` });
  const list = await s.readHistory();
  assert.equal(list.length, HISTORY_LIMIT);
  assert.equal(list[0].email, `u${HISTORY_LIMIT + 4}@x.test`);
});

test("clearActive removes the record", async () => {
  const e = await env();
  const s = liveState(e);
  await s.writeActive({ email: "a@x.test", tokens });
  await s.clearActive();
  assert.equal(await s.readActive(), null);
});

test("n8nOutcome", () => {
  assert.equal(n8nOutcome({ skipped: true }), "not configured");
  assert.equal(n8nOutcome({ ok: false }), "failed");
  assert.equal(n8nOutcome({ ok: true, created: true }), "created");
  assert.equal(n8nOutcome({ ok: true }), "updated");
});
