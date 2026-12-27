// Pure helpers for goal progress, status and dates. No data access here.
import type { Goal } from "./types";

export type GoalStatus = "done" | "on-track" | "due-soon" | "overdue";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Goals due within this many days show as "Due soon". */
export const DUE_SOON_DAYS = 14;

function toUtc(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysBetween(from: string, to: string) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

export function daysLeft(goal: Goal, today: string) {
  return daysBetween(today, goal.deadline);
}

export function progress(goal: Goal) {
  if (goal.milestones.length === 0) return 0;
  return Math.round((doneCount(goal) / goal.milestones.length) * 100);
}

export function doneCount(goal: Goal) {
  return goal.milestones.filter((m) => m.done).length;
}

export function goalStatus(goal: Goal, today: string): GoalStatus {
  if (goal.milestones.length > 0 && progress(goal) === 100) return "done";
  const left = daysLeft(goal, today);
  if (left < 0) return "overdue";
  if (left <= DUE_SOON_DAYS) return "due-soon";
  return "on-track";
}

export function daysLeftLabel(goal: Goal, today: string) {
  if (goal.milestones.length > 0 && progress(goal) === 100) return "Completed";
  const left = daysLeft(goal, today);
  if (left < 0) return `${Math.abs(left)} day${left === -1 ? "" : "s"} overdue`;
  if (left === 0) return "Due today";
  return `${left} day${left === 1 ? "" : "s"} left`;
}

export function formatDate(date: string, opts: Intl.DateTimeFormatOptions = {}) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    ...opts,
  });
}

/** The unfinished goal with the nearest deadline (overdue goals first). */
export function focusGoal(goals: Goal[]) {
  return goals
    .filter((g) => progress(g) < 100)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
}
