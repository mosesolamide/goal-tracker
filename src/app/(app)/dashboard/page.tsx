import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { GoalCard } from "@/components/goal-card";
import { ArrowRightIcon, BellIcon, CalendarIcon, CheckCircleIcon, TargetIcon, UploadIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import { StatusBadge, statusBarColor } from "@/components/ui/status-badge";
import { getCurrentUser, getGoals, getNextReminder, getReminderSettings, getToday } from "@/lib/data";
import { daysLeftLabel, doneCount, focusGoal, formatDate, goalStatus, progress } from "@/lib/goals";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [user, goals, settings, next] = await Promise.all([
    getCurrentUser(),
    getGoals(),
    getReminderSettings(),
    getNextReminder(),
  ]);
  const today = await getToday();

  if (goals.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Hey {user.firstName} 👋</h1>
        <div className="mt-6">
          <EmptyState
            icon={<UploadIcon />}
            title="Let's set up your goals"
            description="Upload the PDF with your goals and we'll turn it into a plan with reminders."
            action={<ButtonLink href="/upload">Upload your goals</ButtonLink>}
          />
        </div>
      </div>
    );
  }

  const focus = focusGoal(goals);
  const active = goals.filter((g) => progress(g) < 100);
  const totalMilestones = goals.reduce((n, g) => n + g.milestones.length, 0);
  const totalDone = goals.reduce((n, g) => n + doneCount(g), 0);
  const nextMilestone = focus?.milestones.find((m) => !m.done);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Hey {user.firstName} 👋</h1>
      <p className="mt-1 text-ink-muted">Here&apos;s where you stand this week.</p>

      {/* This week's focus: the unfinished goal with the nearest deadline */}
      {focus && (
        <section aria-labelledby="focus" className="mt-6">
          <Card className="overflow-hidden">
            <div className="border-b border-line bg-brand-soft px-5 py-3 sm:px-6">
              <h2 id="focus" className="text-sm font-semibold text-brand-ink">
                This week&apos;s focus
              </h2>
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xl font-semibold">{focus.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                    <CalendarIcon size={16} />
                    Due {formatDate(focus.deadline)} · {daysLeftLabel(focus, today)}
                  </p>
                </div>
                <StatusBadge status={goalStatus(focus, today)} />
              </div>

              {nextMilestone && (
                <p className="mt-4 rounded-lg bg-subtle px-4 py-3">
                  <span className="text-sm text-ink-muted">Next step: </span>
                  <span className="font-medium">{nextMilestone.title}</span>
                </p>
              )}

              <div className="mt-4 flex items-center gap-3">
                <ProgressBar
                  value={progress(focus)}
                  label={`${focus.title} progress`}
                  colorClass={statusBarColor[goalStatus(focus, today)]}
                />
                <span className="shrink-0 text-sm text-ink-muted">
                  {doneCount(focus)} of {focus.milestones.length}
                </span>
              </div>

              <ButtonLink href={`/goals/${focus.id}`} className="mt-5 w-full sm:w-auto">
                Update progress
              </ButtonLink>
            </div>
          </Card>
        </section>
      )}

      {/* Quick stats */}
      <section aria-label="Summary" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat icon={<TargetIcon />} label="Active goals" value={String(active.length)} />
        <Stat icon={<CheckCircleIcon />} label="Milestones done" value={`${totalDone} / ${totalMilestones}`} />
        <Stat
          icon={<BellIcon />}
          label="Next reminder"
          value={
            settings.paused
              ? "Paused"
              : !next
                ? "None planned"
                : `${formatDate(next.date, { weekday: "short", year: undefined })}, ${next.time}`
          }
          href="/reminders"
        />
      </section>

      {/* All goals */}
      <section aria-labelledby="your-goals" className="mt-10">
        <div className="flex items-center justify-between">
          <SectionTitle id="your-goals">Your goals</SectionTitle>
          <Link
            href="/goals"
            className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-ink hover:underline"
          >
            See all <ArrowRightIcon size={16} />
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {goals.map((g) => (
            <GoalCard key={g.id} goal={g} today={today} />
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ icon, label, value, href }: { icon: ReactNode; label: string; value: string; href?: string }) {
  const inner = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-subtle text-ink-muted">
        {icon}
      </span>
      <div>
        <p className="text-sm text-ink-muted">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </>
  );
  const cls = "flex items-center gap-3 rounded-card border border-line bg-surface p-4 shadow-card";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-brand/50`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
