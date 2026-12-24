// Everything the dashboard shows, for either mode. Never returns raw tokens.
import { isDemo } from "./mode.js";
import { openWorkspace, validId } from "./demo.js";
import { liveState } from "./store.js";

export function mask(token) {
  if (!token) return null;
  return `${token.slice(0, 9)}…${token.slice(-4)}`;
}

export async function getView(demoId) {
  const demo = isDemo();
  if (demo && !validId(demoId)) return { demo, error: "Your demo session cookie is missing. Reload the page to start a new one." };
  let state;
  try {
    state = demo ? (await openWorkspace(demoId)).state : liveState();
  } catch (e) {
    return { demo, error: String(e.message || e) };
  }
  let active = null;
  let error = null;
  try {
    active = await state.readActive();
  } catch (e) {
    error = `Stored account could not be decrypted: ${e.message}. Check GAUTH_ENCRYPTION_KEY.`;
  }
  const [raw, history, deliveries] = await Promise.all([state.readRaw(), state.readHistory(), state.readDeliveries()]);
  return {
    demo,
    error,
    active: active && {
      email: active.email,
      name: active.name,
      hue: active.hue,
      picture: active.picture || null,
      connectedAt: active.connectedAt,
      n8nCredentialId: active.n8nCredentialId || null,
      scopes: (active.tokens?.scope || "").split(" ").filter(Boolean),
      accessMasked: mask(active.tokens?.access_token),
      refreshMasked: mask(active.tokens?.refresh_token),
      expiry: active.tokens?.expiry_date || null,
    },
    sealed: raw?.sealedTokens || null,
    legacyPlaintext: Boolean(raw && !raw.sealedTokens && raw.tokens),
    history,
    deliveries,
  };
}
