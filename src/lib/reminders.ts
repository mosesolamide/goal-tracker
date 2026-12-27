// The reminder engine: picks who is due, which goal to write about, and sends it by email and notification.
import { reminderEmail } from "../emails/templates";
import { writeReminder, type ReminderCopy } from "./ai";
import { appUrl } from "./config";
import { query } from "./db";
import { findGoals } from "./goal-store";
import { daysLeftLabel, doneCount } from "./goals";
import { emailConfigured, sendEmail } from "./mailer";
import { sendPush } from "./push";
import { countdownGoal, isActive, localDateTime, nextReminderAt } from "./schedule";
import type { Frequency, Goal, Tone } from "./types";

const MAX_ATTEMPTS = 3;

type Recipient = {
  id: string;
  email: string;
  first_name: string;
  time_zone: string;
  frequency: Frequency;
  reminder_day: string;
  reminder_time: string;
  tone: Tone;
  paused: boolean;
  verified: boolean;
  unsubscribe_token: string;
  reminder_attempts: number;
};

const COLUMNS =
  "id, email, first_name, time_zone, frequency, reminder_day, reminder_time, tone, paused, email_verified_at IS NOT NULL AS verified, unsubscribe_token, reminder_attempts";

const findRecipient = async (userId: string) =>
  (await query<Recipient>(`SELECT ${COLUMNS} FROM users WHERE id = $1`, [userId]))[0];

/** Call this after anything that changes when the next reminder should go out. */
export async function reschedule(userId: string) {
  const user = await findRecipient(userId);
  if (!user) return;
  const next = nextReminderAt(
    { frequency: user.frequency, day: user.reminder_day, time: user.reminder_time, tone: user.tone, paused: user.paused },
    await findGoals(userId),
    user.time_zone,
    new Date(),
  );
  await query("UPDATE users SET next_reminder_at = $2, reminder_attempts = 0 WHERE id = $1", [userId, next]);
}

/** A goal on a countdown day wins. Otherwise goals take turns: the one reminded longest ago goes next. */
async function pickGoal(user: Recipient, goals: Goal[], today: string): Promise<Goal | undefined> {
  const urgent = user.frequency === "smart" ? countdownGoal(goals, today) : undefined;
  if (urgent) return urgent;
  const last = await query<{ goal_id: string; at: Date }>(
    "SELECT goal_id, max(sent_at) AS at FROM sent_reminders WHERE user_id = $1 GROUP BY goal_id", [user.id],
  );
  const lastSent = new Map(last.map((r) => [r.goal_id, r.at.getTime()]));
  return goals
    .filter(isActive)
    .sort((a, b) => (lastSent.get(a.id) ?? 0) - (lastSent.get(b.id) ?? 0) || a.deadline.localeCompare(b.deadline))[0];
}

type Channel = "email" | "push";

/** Writes and sends one reminder. Returns false if there's no unfinished goal to write about. */
async function sendOne(user: Recipient, channels: Channel[] = ["email", "push"]): Promise<boolean> {
  const today = localDateTime(new Date(), user.time_zone).date;
  const goal = await pickGoal(user, await findGoals(user.id), today);
  if (!goal) return false;

  const recent = await query<{ subject: string }>(
    "SELECT subject FROM sent_reminders WHERE goal_id = $1 ORDER BY sent_at DESC LIMIT 5", [goal.id],
  );
  const copy = await writeReminder({
    firstName: user.first_name, goal, today, tone: user.tone, recentSubjects: recent.map((r) => r.subject),
  });

  // One working channel is enough. If none works, throw so it's tried again.
  let sent = 0;
  let problem: unknown = new Error("No device accepted the notification");
  if (channels.includes("push")) {
    sent += await sendPush(user.id, { title: copy.subject, body: copy.message.slice(0, 500), url: `/goals/${goal.id}` });
  }
  if (channels.includes("email") && user.verified && emailConfigured()) {
    try {
      await emailReminder(user, goal, copy, today);
      sent++;
    } catch (e) {
      problem = e;
      if (sent) console.error("[reminders] email failed, notification sent:", e instanceof Error ? e.message : e);
    }
  }
  if (!sent) throw problem;

  await query("INSERT INTO sent_reminders (user_id, goal_id, subject, message) VALUES ($1, $2, $3, $4)", [
    user.id, goal.id, copy.subject, copy.message,
  ]);
  return true;
}

async function emailReminder(user: Recipient, goal: Goal, copy: ReminderCopy, today: string) {
  const base = appUrl();
  const { html, text } = reminderEmail({
    firstName: user.first_name,
    goalTitle: goal.title,
    timeLeft: daysLeftLabel(goal, today),
    done: doneCount(goal),
    total: goal.milestones.length,
    message: copy.message,
    nextStep: copy.nextStep,
    ctaUrl: `${base}/goals/${goal.id}`,
    settingsUrl: `${base}/reminders`,
    unsubscribeUrl: `${base}/unsubscribe?token=${user.unsubscribe_token}`,
  });
  await sendEmail({
    to: user.email, subject: copy.subject, html, text,
    headers: {
      "List-Unsubscribe": `<${base}/api/unsubscribe?token=${user.unsubscribe_token}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}

/** Sends a reminder right now, for the test buttons. */
export async function sendReminderNow(userId: string, channel: Channel) {
  const user = await findRecipient(userId);
  return user ? sendOne(user, [channel]) : false;
}

/** Sends every reminder that's due. Safe to run in several app instances at once. */
export async function runDueReminders() {
  if (!process.env.DATABASE_URL) return;
  for (;;) {
    // Claim one person by moving their time 10 minutes ahead. If this process dies
    // half way, they're picked up again then. SKIP LOCKED stops two instances sharing one.
    const [user] = await query<Recipient>(
      `UPDATE users SET next_reminder_at = now() + interval '10 minutes', reminder_attempts = reminder_attempts + 1
       WHERE id = (
         SELECT id FROM users WHERE next_reminder_at <= now() AND NOT paused
           AND (($1 AND email_verified_at IS NOT NULL) OR EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = users.id))
         ORDER BY next_reminder_at LIMIT 1 FOR UPDATE SKIP LOCKED
       ) RETURNING ${COLUMNS}`,
      [emailConfigured()],
    );
    if (!user) return;
    try {
      await sendOne(user);
      await reschedule(user.id);
    } catch (e) {
      console.error(`[reminders] attempt ${user.reminder_attempts} failed:`, e instanceof Error ? e.message : e);
      // After a few tries, skip this one and wait for the next reminder day.
      if (user.reminder_attempts >= MAX_ATTEMPTS) await reschedule(user.id);
    }
  }
}
