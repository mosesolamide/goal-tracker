import Link from "next/link";
import { CalendarIcon, ChevronRightIcon } from "@/components/icons";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { StatusBadge, statusBarColor } from "@/components/ui/status-badge";
import { daysLeftLabel, doneCount, formatDate, goalStatus, progress } from "@/lib/goals";
import type { Goal } from "@/lib/types";

/** Compact card used on the dashboard grid. */
export function GoalCard({ goal, today }: { goal: Goal; today: string }) {
  return (
    <Link
      href={`/goals/${goal.id}`}
      className="group flex items-center gap-4 rounded-card border border-line bg-surface p-4 shadow-card transition-colors hover:border-brand/50"
    >
      <ProgressRing value={progress(goal)} label={`${goal.title} progress`} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold group-hover:text-brand-ink">{goal.title}</p>
        <p className="mt-0.5 text-sm text-ink-muted">
          {doneCount(goal)} of {goal.milestones.length} milestones · {daysLeftLabel(goal, today)}
        </p>
        <div className="mt-2">
          <StatusBadge status={goalStatus(goal, today)} />
        </div>
      </div>
      <ChevronRightIcon className="shrink-0 text-ink-muted group-hover:text-brand-ink" />
    </Link>
  );
}

/** Wider row used on the Goals list. */
export function GoalRow({ goal, today }: { goal: Goal; today: string }) {
  const status = goalStatus(goal, today);
  return (
    <Link
      href={`/goals/${goal.id}`}
      className="group block rounded-card border border-line bg-surface p-5 shadow-card transition-colors hover:border-brand/50"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold group-hover:text-brand-ink">{goal.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
            <CalendarIcon size={16} />
            Due {formatDate(goal.deadline)} · {daysLeftLabel(goal, today)}
          </p>
        </div>
        <StatusBadge status={status} />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <ProgressBar value={progress(goal)} label={`${goal.title} progress`} colorClass={statusBarColor[status]} />
        <span className="w-20 shrink-0 text-right text-sm text-ink-muted">
          {doneCount(goal)}/{goal.milestones.length} done
        </span>
      </div>
    </Link>
  );
}
