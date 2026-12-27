// Works out when the next reminder goes out. Pure functions, no data access.
import { daysBetween, progress } from "./goals";
import type { Goal, ReminderSettings } from "./types";

/** "Smart" sends an extra reminder when a goal has exactly this many days left. */
const COUNTDOWN = [14, 10, 7, 5, 3, 2, 1, 0];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function parts(at: Date, timeZone: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(at).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, second: p.second };
}

/** The date (YYYY-MM-DD) and time (HH:MM) on the clock in a time zone. */
export function localDateTime(at: Date, timeZone: string) {
  const { date, time } = parts(at, timeZone);
  return { date, time };
}

export function isTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** The moment when the clock in `timeZone` shows this date and time. */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const offsetAt = (ms: number) => {
    const p = parts(new Date(ms), timeZone);
    return Date.parse(`${p.date}T${p.time}:${p.second}Z`) - ms;
  };
  // The second pass corrects times near a daylight-saving change.
  const first = wall - offsetAt(wall);
  return new Date(wall - offsetAt(first));
}

function addDays(date: string, n: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

export const isActive = (g: Goal) => progress(g) < 100;

/** The nearest unfinished goal on a countdown day, if there is one. */
export function countdownGoal(goals: Goal[], date: string): Goal | undefined {
  return goals
    .filter((g) => isActive(g) && COUNTDOWN.includes(daysBetween(date, g.deadline)))
    .sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
}

/** When the next reminder should go out after `now`, or null if there's nothing to send. */
export function nextReminderAt(
  settings: ReminderSettings, goals: Goal[], timeZone: string, now: Date,
): Date | null {
  if (settings.paused || !goals.some(isActive)) return null;
  const today = localDateTime(now, timeZone).date;
  for (let i = 0; i <= 8; i++) {
    const date = addDays(today, i);
    const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
    const due =
      settings.frequency === "daily" ||
      weekday === settings.day ||
      (settings.frequency === "smart" && countdownGoal(goals, date) !== undefined);
    if (!due) continue;
    const at = zonedToUtc(date, settings.time, timeZone);
    if (at > now) return at;
  }
  return null;
}
