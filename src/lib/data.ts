// Every page reads data through these functions. Each one only returns
// data that belongs to the logged-in user.
import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSessionUserId } from "./auth";
import { query } from "./db";
import { findGoals, isUuid } from "./goal-store";
import { pushPublicKey } from "./push";
import { localDateTime } from "./schedule";
import type { Frequency, Goal, ReminderSettings, SentReminder, Tone, User } from "./types";

type UserRow = {
  id: string;
  email: string;
  first_name: string;
  time_zone: string;
  verified: boolean;
  frequency: Frequency;
  reminder_day: string;
  reminder_time: string;
  tone: Tone;
  paused: boolean;
  next_reminder_at: Date | null;
};

// cache() means several components on one page share a single query.
const findUser = cache(async (): Promise<UserRow | null> => {
  const id = await getSessionUserId();
  if (!id) return null;
  const [row] = await query<UserRow>(
    `SELECT id, email, first_name, time_zone, email_verified_at IS NOT NULL AS verified,
       frequency, reminder_day, reminder_time, tone, paused, next_reminder_at
     FROM users WHERE id = $1`,
    [id],
  );
  return row ?? null;
});

async function requireUser(): Promise<UserRow> {
  return (await findUser()) ?? redirect("/login");
}

const toUser = (u: UserRow): User => ({
  firstName: u.first_name, email: u.email, timeZone: u.time_zone, emailVerified: u.verified,
});

/** Today's date as YYYY-MM-DD in the user's time zone. */
export async function getToday(): Promise<string> {
  const user = await requireUser();
  return localDateTime(new Date(), user.time_zone).date;
}

export async function getCurrentUser(): Promise<User> {
  return toUser(await requireUser());
}

/** For pages anyone can open. Returns null when nobody is logged in. */
export async function getOptionalUser(): Promise<User | null> {
  const user = await findUser();
  return user && toUser(user);
}

export const getGoals = cache(async (): Promise<Goal[]> => findGoals((await requireUser()).id));

export const getGoal = cache(async (id: string): Promise<Goal | undefined> => {
  const user = await requireUser();
  return isUuid(id) ? (await findGoals(user.id, id))[0] : undefined;
});

/** The latest reminders sent for this goal, newest first. */
export async function getRemindersForGoal(goalId: string): Promise<SentReminder[]> {
  const user = await requireUser();
  return query<SentReminder>(
    `SELECT id, goal_id AS "goalId", to_char(sent_at AT TIME ZONE $3, 'YYYY-MM-DD') AS "sentOn", subject, message AS preview
     FROM sent_reminders WHERE user_id = $1 AND goal_id = $2 ORDER BY sent_at DESC LIMIT 20`,
    [user.id, goalId, user.time_zone],
  );
}

export async function getReminderSettings(): Promise<ReminderSettings> {
  const u = await requireUser();
  return { frequency: u.frequency, day: u.reminder_day, time: u.reminder_time, tone: u.tone, paused: u.paused };
}

/** What the browser needs to turn notifications on, and the devices where they're on already. */
export async function getPushSetup(): Promise<{ publicKey: string; endpoints: string[] }> {
  const user = await requireUser();
  const [publicKey, rows] = await Promise.all([
    pushPublicKey(),
    query<{ endpoint: string }>("SELECT endpoint FROM push_subscriptions WHERE user_id = $1", [user.id]),
  ]);
  return { publicKey, endpoints: rows.map((r) => r.endpoint) };
}

/** Null when reminders are paused or there's no unfinished goal. */
export async function getNextReminder(): Promise<{ date: string; time: string } | null> {
  const user = await requireUser();
  return user.next_reminder_at && localDateTime(user.next_reminder_at, user.time_zone);
}

/** Goals found in the latest PDF, kept until the user confirms them. */
export async function getExtractedGoals(): Promise<Goal[]> {
  const user = await requireUser();
  const [row] = await query<{ goals: Goal[] }>("SELECT goals FROM goal_drafts WHERE user_id = $1", [user.id]);
  return row?.goals ?? [];
}
