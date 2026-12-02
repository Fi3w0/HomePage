import type { Account } from "../../shared/api.ts";
import { type Db, parseJson } from "../db/index.ts";

export const SESSION_COOKIE = "hp_session";
export const SESSION_TTL_MS = 30 * 86_400_000;

// Only a hash of the token is stored, so a copied database can't be used to log in.
const hash = (token: string) => new Bun.CryptoHasher("sha256").update(token).digest("hex");

export function createSession(db: Db, account: Account | null = null, now = Date.now()): string {
  const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  db.query("DELETE FROM sessions WHERE expires_at < ?").run(now);
  db.query("INSERT INTO sessions (id, expires_at, account) VALUES (?, ?, ?)").run(
    hash(token),
    now + SESSION_TTL_MS,
    account ? JSON.stringify(account) : null,
  );
  return token;
}

/** The Discord account a live session signed in with, or null. */
export function sessionAccount(db: Db, token: string | undefined, now = Date.now()): Account | null {
  if (!token || token.length > 100) return null;
  const row = db
    .query<{ expires_at: number; account: string | null }, [string]>(
      "SELECT expires_at, account FROM sessions WHERE id = ?",
    )
    .get(hash(token));
  if (!row || row.expires_at <= now || !row.account) return null;
  const a = parseJson<Partial<Account>>(row.account, {});
  return typeof a.name === "string"
    ? { name: a.name, avatar: typeof a.avatar === "string" ? a.avatar : null }
    : null;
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
