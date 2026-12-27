import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, MailIcon } from "@/components/icons";
import { reminderEmail } from "@/emails/templates";
import { plainReminder } from "@/lib/ai";
import { APP_NAME } from "@/lib/config";
import { getGoals, getOptionalUser, getToday } from "@/lib/data";
import { daysLeftLabel, doneCount, focusGoal } from "@/lib/goals";
import type { Goal } from "@/lib/types";

export const metadata: Metadata = { title: "Reminder email preview" };

// Shown to visitors who don't have goals yet.
const SAMPLE_TODAY = "2026-12-16";
const SAMPLE_GOAL: Goal = {
  id: "sample",
  title: "Ship my portfolio site",
  deadline: "2026-12-28",
  why: "I'm applying for frontend roles in January.",
  milestones: [
    { id: "1", title: "Pick 3 best projects", done: true },
    { id: "2", title: "Finish the design in Figma", done: true },
    { id: "3", title: "Build the site in Next.js", done: false },
    { id: "4", title: "Deploy and share the link", done: false },
  ],
};

export default async function EmailPreviewPage() {
  const user = await getOptionalUser();
  const ownGoal = user ? focusGoal(await getGoals()) : undefined;
  const goal = ownGoal ?? SAMPLE_GOAL;
  const today = ownGoal ? await getToday() : SAMPLE_TODAY;
  const copy = plainReminder(goal, today);
  const { html } = reminderEmail({
    ...copy,
    firstName: user?.firstName ?? "Tobi",
    goalTitle: goal.title,
    timeLeft: daysLeftLabel(goal, today),
    done: doneCount(goal),
    total: goal.milestones.length,
    ctaUrl: ownGoal ? `/goals/${goal.id}` : user ? "/upload" : "/signup",
    settingsUrl: "/reminders",
    unsubscribeUrl: "/reminders",
  });

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <Link
        href={user ? "/reminders" : "/"}
        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeftIcon size={18} />
        {user ? "Back to reminders" : "Back"}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Reminder email preview</h1>
      <p className="mt-1 text-ink-muted">
        This is the layout of your reminders. The real message is written fresh each time, in the tone you pick.
      </p>
      <div className="mt-6 overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="flex items-center gap-3 border-b border-line bg-subtle px-4 py-3 text-sm">
          <MailIcon size={18} className="shrink-0 text-ink-muted" />
          <div className="min-w-0">
            <p className="truncate font-medium">Subject: {copy.subject}</p>
            <p className="truncate text-ink-muted">
              {APP_NAME} → {user?.email ?? "you@example.com"}
            </p>
          </div>
        </div>
        {/* The same HTML that gets sent. The sandbox stops it running scripts. */}
        <iframe
          title="Reminder email"
          srcDoc={html}
          sandbox="allow-same-origin allow-top-navigation-by-user-activation"
          className="h-[620px] w-full bg-white"
        />
      </div>
    </div>
  );
}
