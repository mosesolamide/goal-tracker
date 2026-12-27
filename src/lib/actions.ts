"use server";

// Everything the UI saves or sends goes through here. Anyone can call these
// directly, so each one checks its input and works only on the logged-in user's data.
import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { resetEmail, verifyEmail } from "../emails/templates";
import { aiConfigured, extractGoals, PdfProblem, readPdfText } from "./ai";
import {
  checkPassword, consumeEmailToken, createEmailToken, endSession, getSessionUserId, hashPassword, startSession,
} from "./auth";
import { appUrl, MAX_UPLOAD_MB } from "./config";
import { allow, query, transaction } from "./db";
import { GoalInput, isUuid, writeMilestones } from "./goal-store";
import { emailConfigured, sendEmail } from "./mailer";
import { isPushEndpoint } from "./push";
import { reschedule, sendReminderNow } from "./reminders";
import { isTimeZone, localDateTime } from "./schedule";
import type { Goal, ReminderSettings } from "./types";

export type ActionResult = { ok: true } | { ok: false; error: string };

const HOUR = 3600;
const fail = (error: string): ActionResult => ({ ok: false, error });
const LOGGED_OUT = fail("You've been logged out. Log in and try again.");
const TOO_MANY = fail("Too many tries. Wait a while and try again.");

/** Logs the real error and shows the user a friendly one. */
async function guard(message: string, work: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await work();
  } catch (e) {
    console.error(`[action] ${message}`, e);
    return fail(message);
  }
}

async function clientIp() {
  const h = await headers();
  // Pxxl sets this header itself, so visitors can't fake it there.
  return h.get("x-pxxl-client-ip") ?? h.get("x-forwarded-for")?.split(",").pop()?.trim() ?? "local";
}

const Email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email, like you@example.com."));
const Password = z.string().min(8, "Use at least 8 characters.").max(200, "Use 200 characters or fewer.");
const FirstName = z.string().trim().min(1, "Enter your first name.").max(60, "Keep your name under 60 characters.");
const TimeZone = z.string().max(100).refine(isTimeZone, "Pick a time zone from the list.");

const firstIssue = (e: z.ZodError) => fail(e.issues[0].message);

async function sendVerification(userId: string, email: string) {
  const token = await createEmailToken(userId, email, "verify");
  await sendEmail({ to: email, subject: "Confirm your email", ...verifyEmail(`${appUrl()}/verify?token=${token}`) });
}

/* ---------- Auth ---------- */

export async function signUp(input: {
  firstName: string; email: string; password: string; timeZone: string;
}): Promise<ActionResult> {
  const parsed = z
    .object({ firstName: FirstName, email: Email, password: Password, timeZone: TimeZone.catch("Africa/Lagos") })
    .safeParse(input);
  if (!parsed.success) return firstIssue(parsed.error);
  const { firstName, email, password, timeZone } = parsed.data;

  return guard("We couldn't create your account. Try again in a minute.", async () => {
    if (!(await allow(`signup:${await clientIp()}`, 10, HOUR))) return TOO_MANY;
    const [user] = await query<{ id: string }>(
      `INSERT INTO users (email, password_hash, first_name, time_zone) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING RETURNING id`,
      [email, await hashPassword(password), firstName, timeZone],
    );
    if (!user) return fail("There's already an account with that email. Log in instead.");
    await startSession(user.id);
    // The account works even if this email fails. They can ask for another one in the app.
    if (emailConfigured()) {
      await sendVerification(user.id, email).catch((e) => console.error("[action] confirmation email failed:", e));
    }
    return { ok: true };
  });
}

export async function logIn(input: { email: string; password: string }): Promise<ActionResult> {
  const wrong = fail("That email or password isn't right. Check them and try again.");
  const parsed = z.object({ email: Email, password: z.string().max(200) }).safeParse(input);
  if (!parsed.success) return wrong;
  const { email, password } = parsed.data;

  return guard("We couldn't log you in. Try again in a minute.", async () => {
    if (!(await allow(`login:${email}`, 10, HOUR / 4))) return TOO_MANY;
    if (!(await allow(`login-ip:${await clientIp()}`, 50, HOUR / 4))) return TOO_MANY;
    const [user] = await query<{ id: string; password_hash: string }>(
      "SELECT id, password_hash FROM users WHERE email = $1", [email],
    );
    if (!(await checkPassword(password, user?.password_hash))) return wrong;
    await startSession(user.id);
    return { ok: true };
  });
}

/** Pass this device's notification address, if it has one, so it stops getting this person's reminders. */
export async function logOut(endpoint?: string) {
  if (typeof endpoint === "string") await disablePush(endpoint);
  await endSession();
  redirect("/login");
}

export async function requestPasswordReset(rawEmail: string): Promise<ActionResult> {
  const parsed = Email.safeParse(rawEmail);
  if (!parsed.success) return firstIssue(parsed.error);
  const email = parsed.data;
  if (!emailConfigured()) return fail("This site can't send email yet, so passwords can't be reset.");

  return guard("We couldn't send the email. Try again in a minute.", async () => {
    if (!(await allow(`reset-ip:${await clientIp()}`, 20, HOUR))) return TOO_MANY;
    if (!(await allow(`reset:${email}`, 3, HOUR))) return TOO_MANY;
    const [user] = await query<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]);
    if (user) {
      const token = await createEmailToken(user.id, email, "reset");
      await sendEmail({ to: email, subject: "Reset your password", ...resetEmail(`${appUrl()}/reset-password?token=${token}`) });
    }
    return { ok: true }; // Same answer either way, so this can't be used to find out who has an account.
  });
}

export async function resetPassword(token: string, password: string): Promise<ActionResult> {
  const parsed = Password.safeParse(password);
  if (!parsed.success) return firstIssue(parsed.error);
  return guard("We couldn't change your password. Try again in a minute.", async () => {
    const userId = await consumeEmailToken(String(token), "reset");
    if (!userId) return fail("That link has expired or was already used. Ask for a new one.");
    // Opening the link proves the email is theirs, so it counts as confirmed too.
    await query(
      "UPDATE users SET password_hash = $2, email_verified_at = COALESCE(email_verified_at, now()) WHERE id = $1",
      [userId, await hashPassword(parsed.data)],
    );
    await query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    await reschedule(userId);
    await startSession(userId);
    return { ok: true };
  });
}

export async function resendVerification(): Promise<ActionResult> {
  return guard("We couldn't send the email. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    if (!emailConfigured()) return fail("This site can't send email yet.");
    if (!(await allow(`verify:${userId}`, 5, HOUR))) return TOO_MANY;
    const [user] = await query<{ email: string }>("SELECT email FROM users WHERE id = $1", [userId]);
    await sendVerification(userId, user.email);
    return { ok: true };
  });
}

export async function confirmEmail(token: string): Promise<ActionResult> {
  return guard("We couldn't confirm your email. Try again in a minute.", async () => {
    const userId = await consumeEmailToken(String(token), "verify");
    if (!userId) return fail("That link has expired or was already used. Ask for a new one in the app.");
    await query("UPDATE users SET email_verified_at = now() WHERE id = $1", [userId]);
    await reschedule(userId);
    return { ok: true };
  });
}

/** Works without logging in, from the link in every reminder. */
export async function unsubscribe(token: string): Promise<ActionResult> {
  return guard("We couldn't unsubscribe you. Try again in a minute.", async () => {
    if (!isUuid(String(token))) return fail("That unsubscribe link isn't complete. Open it from the email again.");
    const rows = await query(
      "UPDATE users SET paused = true, next_reminder_at = NULL WHERE unsubscribe_token = $1 RETURNING id", [token],
    );
    return rows.length ? { ok: true } : fail("That link doesn't match an account.");
  });
}

/* ---------- Upload and goals ---------- */

/** Reads the goals in a PDF and keeps them as a draft for the review screen. The PDF itself isn't stored. */
export async function uploadGoalsPdf(formData: FormData): Promise<ActionResult> {
  return guard("We couldn't read that PDF. Try again, or type your goals in yourself.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) return fail("Choose a PDF first.");
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return fail(`The limit is ${MAX_UPLOAD_MB} MB. Try a smaller PDF.`);
    const pdf = Buffer.from(await file.arrayBuffer());
    if (!pdf.subarray(0, 1024).includes("%PDF-")) return fail("That file isn't a PDF. Export your goals as a PDF and try again.");
    if (!aiConfigured()) return fail("PDF reading isn't switched on yet. You can type your goals in yourself for now.");
    let text: string;
    try {
      text = await readPdfText(pdf);
    } catch (e) {
      if (e instanceof PdfProblem) return fail(e.message);
      throw e;
    }
    if (!(await allow(`upload:${userId}`, 10, 24 * HOUR))) return fail("You've uploaded 10 PDFs today. Try again tomorrow, or type your goals in yourself.");

    const [user] = await query<{ time_zone: string }>("SELECT time_zone FROM users WHERE id = $1", [userId]);
    const found = await extractGoals(text, localDateTime(new Date(), user.time_zone).date);
    if (found.length === 0) return fail("We couldn't find any goals in that PDF. Try another one, or type them in yourself.");
    const draft: Goal[] = found.slice(0, 30).map((g) => ({
      id: randomUUID(),
      title: g.title.slice(0, 200),
      deadline: /^\d{4}-\d{2}-\d{2}$/.test(g.deadline) ? g.deadline : "",
      why: g.why.slice(0, 2000),
      milestones: g.milestones.slice(0, 50).map((title) => ({ id: randomUUID(), title: title.slice(0, 200), done: false })),
    }));
    await query(
      "INSERT INTO goal_drafts (user_id, goals) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET goals = excluded.goals",
      [userId, JSON.stringify(draft)],
    );
    return { ok: true };
  });
}

/** Adds the goals confirmed on the review screen. */
export async function saveGoals(goals: Goal[]): Promise<ActionResult> {
  const parsed = z.array(GoalInput).min(1, "Add at least one goal.").max(50, "Save 50 goals or fewer at a time.").safeParse(goals);
  if (!parsed.success) return firstIssue(parsed.error);
  return guard("We couldn't save your goals. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    await transaction(async (client) => {
      for (const goal of parsed.data) {
        const { rows } = await client.query<{ id: string }>(
          "INSERT INTO goals (user_id, title, deadline, why) VALUES ($1, $2, $3, $4) RETURNING id",
          [userId, goal.title, goal.deadline, goal.why],
        );
        await writeMilestones(client, rows[0].id, goal);
      }
      await client.query("DELETE FROM goal_drafts WHERE user_id = $1", [userId]);
    });
    await reschedule(userId);
    refresh();
    return { ok: true };
  });
}

export async function updateGoal(goal: Goal): Promise<ActionResult> {
  const parsed = GoalInput.safeParse(goal);
  if (!parsed.success) return firstIssue(parsed.error);
  const g = parsed.data;
  return guard("We couldn't save your changes. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    const found = isUuid(g.id) && (await transaction(async (client) => {
      const { rowCount } = await client.query(
        "UPDATE goals SET title = $3, deadline = $4, why = $5 WHERE id = $1 AND user_id = $2",
        [g.id, userId, g.title, g.deadline, g.why],
      );
      if (rowCount) await writeMilestones(client, g.id, g);
      return Boolean(rowCount);
    }));
    if (!found) return fail("That goal doesn't exist any more.");
    await reschedule(userId);
    refresh();
    return { ok: true };
  });
}

export async function deleteGoal(goalId: string): Promise<ActionResult> {
  return guard("We couldn't delete that goal. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    if (!isUuid(String(goalId))) return fail("That goal doesn't exist any more.");
    await query("DELETE FROM goals WHERE id = $1 AND user_id = $2", [goalId, userId]);
    await reschedule(userId);
    return { ok: true };
  });
}

export async function setMilestoneDone(milestoneId: string, done: boolean): Promise<ActionResult> {
  return guard("We couldn't save that. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    const rows = isUuid(String(milestoneId))
      ? await query(
          `UPDATE milestones m SET done = $3 FROM goals g
           WHERE m.id = $1 AND g.id = m.goal_id AND g.user_id = $2 RETURNING m.id`,
          [milestoneId, userId, done === true],
        )
      : [];
    if (!rows.length) return fail("That milestone doesn't exist any more. Refresh the page.");
    await reschedule(userId);
    refresh();
    return { ok: true };
  });
}

/* ---------- Reminders ---------- */

const Settings = z.object({
  frequency: z.enum(["daily", "weekly", "smart"]),
  day: z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time."),
  tone: z.enum(["gentle", "coach", "tough"]),
  paused: z.boolean(),
});

export async function saveReminderSettings(settings: ReminderSettings): Promise<ActionResult> {
  const parsed = Settings.safeParse(settings);
  if (!parsed.success) return firstIssue(parsed.error);
  const s = parsed.data;
  return guard("We couldn't save your settings. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    await query(
      "UPDATE users SET frequency = $2, reminder_day = $3, reminder_time = $4, tone = $5, paused = $6 WHERE id = $1",
      [userId, s.frequency, s.day, s.time, s.tone, s.paused],
    );
    await reschedule(userId);
    refresh();
    return { ok: true };
  });
}

export async function sendTestEmail(): Promise<ActionResult> {
  return guard("We couldn't send the email. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    if (!emailConfigured()) return fail("This site can't send email yet.");
    const [user] = await query<{ verified: boolean }>(
      "SELECT email_verified_at IS NOT NULL AS verified FROM users WHERE id = $1", [userId],
    );
    if (!user.verified) return fail("Confirm your email first. We sent you a link when you signed up.");
    if (!(await allow(`test-email:${userId}`, 5, HOUR))) return TOO_MANY;
    if (!(await sendReminderNow(userId, "email"))) return fail("Add a goal first, so there's something to remind you about.");
    return { ok: true };
  });
}

const Subscription = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  p256dh: z.string().regex(/^[\w-]{80,100}$/),
  auth: z.string().regex(/^[\w-]{16,40}$/),
});

/** Turns on notifications for the device that asked. */
export async function enablePush(subscription: { endpoint: string; p256dh: string; auth: string }): Promise<ActionResult> {
  const parsed = Subscription.safeParse(subscription);
  if (!parsed.success) return fail("This browser's notifications aren't supported. Try Chrome.");
  const { endpoint, p256dh, auth } = parsed.data;
  return guard("We couldn't turn on notifications. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    if (!(await allow(`push:${userId}`, 20, HOUR))) return TOO_MANY;
    await query(
      `INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth) VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = $2, p256dh = $3, auth = $4, created_at = now()`,
      [endpoint, userId, p256dh, auth],
    );
    // Keep the newest 10 devices.
    await query(
      `DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint NOT IN
         (SELECT endpoint FROM push_subscriptions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10)`,
      [userId],
    );
    await reschedule(userId);
    return { ok: true };
  });
}

export async function disablePush(endpoint: string): Promise<ActionResult> {
  return guard("We couldn't turn off notifications. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    await query("DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2", [String(endpoint), userId]);
    return { ok: true };
  });
}

export async function sendTestPush(): Promise<ActionResult> {
  return guard("We couldn't send the notification. Turn notifications off and on again, then retry.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    if (!(await allow(`test-push:${userId}`, 5, HOUR))) return TOO_MANY;
    if (!(await sendReminderNow(userId, "push"))) return fail("Add a goal first, so there's something to remind you about.");
    return { ok: true };
  });
}

/* ---------- Account ---------- */

export async function updateProfile(profile: { firstName: string; email: string; timeZone: string }): Promise<ActionResult> {
  const parsed = z.object({ firstName: FirstName, email: Email, timeZone: TimeZone }).safeParse(profile);
  if (!parsed.success) return firstIssue(parsed.error);
  const { firstName, email, timeZone } = parsed.data;
  return guard("We couldn't save your settings. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    const [before] = await query<{ email: string }>("SELECT email FROM users WHERE id = $1", [userId]);
    const changed = before.email !== email;
    if (changed) {
      if (!(await allow(`verify:${userId}`, 5, HOUR))) return TOO_MANY;
      const [taken] = await query("SELECT 1 FROM users WHERE email = $1 AND id <> $2", [email, userId]);
      if (taken) return fail("Another account already uses that email.");
    }
    // A new address has to be confirmed before it gets reminders.
    await query(
      `UPDATE users SET first_name = $2, time_zone = $4,
         email_verified_at = CASE WHEN email = $3 THEN email_verified_at END, email = $3 WHERE id = $1`,
      [userId, firstName, email, timeZone],
    );
    if (changed && emailConfigured()) {
      await sendVerification(userId, email).catch((e) => console.error("[action] confirmation email failed:", e));
    }
    await reschedule(userId);
    refresh();
    return { ok: true };
  });
}

/** Deletes the user. The database removes their goals, reminders and sessions with them. */
export async function deleteAccount(): Promise<ActionResult> {
  return guard("We couldn't delete your account. Try again in a minute.", async () => {
    const userId = await getSessionUserId();
    if (!userId) return LOGGED_OUT;
    await query("DELETE FROM users WHERE id = $1", [userId]);
    await endSession();
    return { ok: true };
  });
}
