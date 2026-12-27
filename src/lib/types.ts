// Shapes the UI uses. src/lib/data.ts maps database rows to these.

export type Milestone = {
  id: string;
  title: string;
  done: boolean;
};

export type Goal = {
  id: string;
  title: string;
  deadline: string; // YYYY-MM-DD. Empty only on the review screen, until the user picks one.
  why: string;
  milestones: Milestone[];
};

export type SentReminder = {
  id: string;
  goalId: string;
  sentOn: string; // YYYY-MM-DD
  subject: string;
  preview: string;
};

export type Tone = "gentle" | "coach" | "tough";
export type Frequency = "daily" | "weekly" | "smart";

export type ReminderSettings = {
  frequency: Frequency;
  day: string;
  time: string; // HH:MM
  tone: Tone;
  paused: boolean;
};

export type User = {
  firstName: string;
  email: string;
  timeZone: string;
  emailVerified: boolean;
};
