# 002 Encrypted token store

## User stories
- As an operator, my Google refresh tokens are never written to disk in plain text.

## Acceptance criteria
- Tokens are sealed with AES-256-GCM using a 32-byte key from `GAUTH_ENCRYPTION_KEY` (base64 or hex).
- The account email is bound as additional authenticated data, so a sealed blob cannot be moved to another account record.
- Live mode refuses to store tokens when the key is missing or malformed, with a clear error.
- A wrong key or a tampered blob fails to decrypt instead of returning garbage.
- Old plain-text records still load and are re-sealed on the next write.
- The dashboard shows the sealed value as stored, so reviewers can see it is ciphertext.
