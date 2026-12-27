// Postgres connection. Set DATABASE_URL (see .env.example).
// The tables are created automatically the first time the app talks to the database.
import { Pool, type PoolClient, type QueryResultRow } from "pg";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  first_name text NOT NULL,
  time_zone text NOT NULL DEFAULT 'Africa/Lagos',
  email_verified_at timestamptz,
  frequency text NOT NULL DEFAULT 'smart',
  reminder_day text NOT NULL DEFAULT 'Monday',
  reminder_time text NOT NULL DEFAULT '08:00',
  tone text NOT NULL DEFAULT 'coach',
  paused boolean NOT NULL DEFAULT false,
  unsubscribe_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  next_reminder_at timestamptz,
  reminder_attempts int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS users_next_reminder ON users (next_reminder_at);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS email_tokens (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  email text NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  deadline date NOT NULL,
  why text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS goals_user ON goals (user_id);

CREATE TABLE IF NOT EXISTS milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  title text NOT NULL,
  done boolean NOT NULL DEFAULT false,
  position int NOT NULL
);
CREATE INDEX IF NOT EXISTS milestones_goal ON milestones (goal_id);

CREATE TABLE IF NOT EXISTS sent_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goal_id uuid NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  sent_at timestamptz NOT NULL DEFAULT now(),
  subject text NOT NULL,
  message text NOT NULL
);
CREATE INDEX IF NOT EXISTS sent_reminders_goal ON sent_reminders (goal_id, sent_at DESC);

-- Goals read from a PDF, waiting for the user to confirm them on the review screen.
CREATE TABLE IF NOT EXISTS goal_drafts (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  goals jsonb NOT NULL
);

-- Devices that get reminders as notifications.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_subscriptions_user ON push_subscriptions (user_id);

-- Keys the app makes for itself (see src/lib/push.ts).
CREATE TABLE IF NOT EXISTS app_secrets (
  name text PRIMARY KEY,
  value jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  count int NOT NULL,
  resets_at timestamptz NOT NULL
);
`;

// Kept on globalThis so dev reloads don't open new pools.
const store = globalThis as unknown as { __pool?: Pool; __schema?: Promise<void> };

function getPool() {
  if (!store.__pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. See .env.example.");
    store.__pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 10_000,
    });
    // Without a listener, a dropped idle connection would crash the server.
    store.__pool.on("error", (e) => console.error("[db] idle connection error:", e.message));
  }
  return store.__pool;
}

async function createSchema() {
  const client = await getPool().connect();
  try {
    // The lock stops two app instances creating tables at the same moment.
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(727001)");
    await client.query(SCHEMA);
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

function ready() {
  store.__schema ??= createSchema().catch((e) => {
    store.__schema = undefined; // try again on the next request
    throw e;
  });
  return store.__schema;
}

export async function query<T extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  return (await getPool().query<T>(sql, params)).rows;
}

export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  await ready();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/** Counts one use of `key`. Returns false once it's been used more than `max` times in the window. */
export async function allow(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const [row] = await query<{ count: number }>(
    `INSERT INTO rate_limits (key, count, resets_at) VALUES ($1, 1, now() + make_interval(secs => $2))
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.resets_at < now() THEN 1 ELSE rate_limits.count + 1 END,
       resets_at = CASE WHEN rate_limits.resets_at < now() THEN excluded.resets_at ELSE rate_limits.resets_at END
     RETURNING count`,
    [key, windowSeconds],
  );
  return row.count <= max;
}
