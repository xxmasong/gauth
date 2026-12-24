# Plan
- `lib/crypto.js`: `parseKey`, `seal`, `open`; envelope `v1.<iv>.<tag>.<ciphertext>` (base64url), 12-byte random IV.
- `lib/state.js` writes `{ email, name, ..., sealedTokens }`; reads open the envelope.
- Demo mode uses `GAUTH_ENCRYPTION_KEY` when set, otherwise a random per-process key (demo tokens are fake; on a key change the visitor is re-seeded).
- Tests with `node --test`.
