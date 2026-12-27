import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { query } from "./db";
import { SESSION_COOKIE } from "./config";

const SESSION_DAYS = 30;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, key) =>
      e ? reject(e) : resolve(key),
    ),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}

/** Pass undefined when there's no such user: it takes the same time, so it doesn't reveal who has an account. */
export async function checkPassword(password: string, stored: string | undefined) {
  const [salt, hash] = (stored ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  const match = timingSafeEqual(await derive(password, salt), Buffer.from(hash, "hex"));
  return match && stored !== undefined;
}

/* ---------- Sessions: a random cookie, with only its hash in the database ---------- */

export async function startSession(userId: string) {
  const token = newToken();
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))",
    [hashToken(token), userId, SESSION_DAYS],
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function getSessionUserId(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await query<{ user_id: string }>(
    "SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()",
    [hashToken(token)],
  );
  return row?.user_id ?? null;
}

/* ---------- One-time links sent by email ---------- */

type TokenKind = "verify" | "reset";

export async function createEmailToken(userId: string, email: string, kind: TokenKind) {
  const token = newToken();
  await query("DELETE FROM email_tokens WHERE (user_id = $1 AND kind = $2) OR expires_at < now()", [userId, kind]);
  await query(
    "INSERT INTO email_tokens (token_hash, user_id, kind, email, expires_at) VALUES ($1, $2, $3, $4, now() + make_interval(hours => $5))",
    [hashToken(token), userId, kind, email, kind === "reset" ? 1 : 72],
  );
  return token;
}

/** Uses up the token. Returns the user id, or null if it's wrong, expired, or their email has changed since. */
export async function consumeEmailToken(token: string, kind: TokenKind): Promise<string | null> {
  const [row] = await query<{ user_id: string }>(
    `DELETE FROM email_tokens t USING users u
     WHERE t.token_hash = $1 AND t.kind = $2 AND t.expires_at > now() AND u.id = t.user_id AND u.email = t.email
     RETURNING t.user_id`,
    [hashToken(token), kind],
  );
  return row?.user_id ?? null;
}
