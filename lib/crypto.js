// Token encryption at rest: AES-256-GCM with a 32-byte key from the environment.
// Envelope: "v1.<iv>.<tag>.<ciphertext>", each part base64url. The account email
// is passed as additional authenticated data, so a sealed blob only opens for the
// record it was written for.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VERSION = "v1";

/** Accepts a 32-byte key as 64 hex chars or base64/base64url. Throws on anything else. */
export function parseKey(raw) {
  if (!raw || typeof raw !== "string") throw new Error("GAUTH_ENCRYPTION_KEY is not set");
  const value = raw.trim();
  const key = /^[0-9a-fA-F]{64}$/.test(value) ? Buffer.from(value, "hex") : Buffer.from(value, "base64");
  if (key.length !== 32) throw new Error("GAUTH_ENCRYPTION_KEY must be 32 bytes (64 hex chars or base64)");
  return key;
}

export function seal(plaintext, key, aad = "") {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(String(aad)));
  const ct = Buffer.concat([cipher.update(String(plaintext), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv, tag, ct].map((p) => (typeof p === "string" ? p : p.toString("base64url"))).join(".");
}

export function open(envelope, key, aad = "") {
  const parts = String(envelope).split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) throw new Error("unrecognised sealed value");
  const [, iv, tag, ct] = parts.map((p, i) => (i === 0 ? p : Buffer.from(p, "base64url")));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(String(aad)));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

export const sealJson = (value, key, aad) => seal(JSON.stringify(value), key, aad);
export const openJson = (envelope, key, aad) => JSON.parse(open(envelope, key, aad));
