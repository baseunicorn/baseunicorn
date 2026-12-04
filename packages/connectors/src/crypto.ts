/**
 * Integration tokens at rest: AES-256-GCM (ARCHITECTURE §7.1). Key = SHA-256 of ENGINE_SECRET_KEY, so any long random
 * string works. Format: "v1.<iv>.<tag>.<ciphertext>" (base64url). Changing the key makes stored tokens unreadable.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

function key(secret = process.env.ENGINE_SECRET_KEY) {
  if (!secret || secret.length < 16) throw new Error("ENGINE_SECRET_KEY must be set (at least 16 characters) to store connector tokens");
  return createHash("sha256").update(secret).digest();
}

export function encryptSecret(plain: string, secret?: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(secret), iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv, c.getAuthTag(), ct].map((x) => (typeof x === "string" ? x : x.toString("base64url"))).join(".");
}

export function decryptSecret(box: string, secret?: string) {
  const [v, iv, tag, ct] = box.split(".");
  if (v !== "v1" || !iv || !tag || ct == null) throw new Error("Unrecognised token format");
  const d = createDecipheriv("aes-256-gcm", key(secret), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]).toString("utf8");
}
