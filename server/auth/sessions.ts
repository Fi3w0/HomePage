import type { Db } from "../db/index.ts";

export const SESSION_COOKIE = "hp_session";
export const SESSION_TTL_MS = 30 * 86_400_000;

// Only a hash of the token is stored, so a copied database can't be used to log in.
const hash = (token: string) => new Bun.CryptoHasher("sha256").update(token).digest("hex");

export function createSession(db: Db, now = Date.now()): string {
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  db.query("DELETE FROM sessions WHERE expires_at < ?").run(now);
  db.query("INSERT INTO sessions (id, expires_at) VALUES (?, ?)").run(hash(token), now + SESSION_TTL_MS);
  return token;
}

export function isValidSession(db: Db, token: string | undefined, now = Date.now()): boolean {
  if (!token || token.length > 100) return false;
  const row = db
    .query<{ expires_at: number }, [string]>("SELECT expires_at FROM sessions WHERE id = ?")
    .get(hash(token));
  return !!row && row.expires_at > now;
}

export function deleteSession(db: Db, token: string | undefined) {
  if (token) db.query("DELETE FROM sessions WHERE id = ?").run(hash(token));
}
