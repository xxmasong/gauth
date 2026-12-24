import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { open, openJson, parseKey, seal, sealJson } from "../lib/crypto.js";

const key = randomBytes(32);

test("round trip", () => {
  const env = seal("secret-token", key, "a@x.test");
  assert.match(env, /^v1\.[\w-]+\.[\w-]+\.[\w-]+$/);
  assert.equal(open(env, key, "a@x.test"), "secret-token");
  assert.deepEqual(openJson(sealJson({ a: 1 }, key, "x"), key, "x"), { a: 1 });
});

test("ciphertext does not contain the plaintext and IVs differ", () => {
  const a = seal("ya29.real-looking-token", key);
  const b = seal("ya29.real-looking-token", key);
  assert.ok(!a.includes("ya29"));
  assert.notEqual(a, b);
});

test("wrong key fails", () => {
  const env = seal("t", key, "a");
  assert.throws(() => open(env, randomBytes(32), "a"));
});

test("tampered ciphertext fails", () => {
  const env = seal("token-value", key, "a");
  const parts = env.split(".");
  const ct = Buffer.from(parts[3], "base64url");
  ct[0] ^= 1;
  parts[3] = ct.toString("base64url");
  assert.throws(() => open(parts.join("."), key, "a"));
});

test("sealed value bound to its account email", () => {
  const env = seal("t", key, "a@x.test");
  assert.throws(() => open(env, key, "b@x.test"));
});

test("parseKey accepts hex and base64, rejects the rest", () => {
  const raw = randomBytes(32);
  assert.deepEqual(parseKey(raw.toString("hex")), raw);
  assert.deepEqual(parseKey(raw.toString("base64")), raw);
  assert.throws(() => parseKey(undefined), /not set/);
  assert.throws(() => parseKey("short"), /32 bytes/);
  assert.throws(() => open("v2.a.b.c", key), /unrecognised/);
});
