import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon, CalendarIcon, MailIcon } from "@/components/icons";
import { MilestoneChecklist } from "@/components/milestone-checklist";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionTitle, Skeleton } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge, statusBarColor } from "@/components/ui/status-badge";
import { getGoal, getRemindersForGoal, getToday } from "@/lib/data";
import { daysLeftLabel, formatDate, goalStatus } from "@/lib/goals";

export async function generateMetadata({ params }: PageProps<"/goals/[id]">): Promise<Metadata> {
  const { id } = await params;
  const goal = await getGoal(id);
  return { title: goal?.title ?? "Goal" };
}

// The page shell shows instantly; the goal streams in.
export default function GoalDetailPage({ params }: PageProps<"/goals/[id]">) {
  return (
    <Suspense fallback={<GoalDetailSkeleton />}>
      <GoalDetail params={params} />
    </Suspense>
  );
}

function GoalDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading goal" className="space-y-4">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="mt-8 h-56 w-full rounded-card" />
    </div>
  );
}

async function GoalDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const goal = await getGoal(id);
  if (!goal) notFound();
  const reminders = await getRemindersForGoal(goal.id);
  const today = await getToday();
  const status = goalStatus(goal, today);

  return (
    <div>
      <Link
        href="/goals"
        className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeftIcon size={18} />
        All goals
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{goal.title}</h1>
        <div className="flex items-center gap-3">
          <StatusBadge status={status} />
          <ButtonLink href={`/goals/${goal.id}/edit`} variant="secondary">
            Edit goal
          </ButtonLink>
        </div>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-ink-muted">
        <CalendarIcon size={18} />
        Due {formatDate(goal.deadline, { weekday: "long" })} · {daysLeftLabel(goal, today)}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* On mobile, "why this matters" comes first */}
        <aside className="lg:order-last">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink-muted">Why this matters</h2>
            <p className="mt-2">{goal.why || "You haven't said why yet. Add it with Edit goal."}</p>
            <p className="mt-4 text-sm text-ink-muted">Your reminders use this to keep you motivated.</p>
          </Card>
        </aside>

        <div className="space-y-10">
          <section aria-labelledby="milestones">
            <SectionTitle id="milestones">Milestones</SectionTitle>
            <MilestoneChecklist
              key={goal.milestones.map((m) => `${m.id}${m.title}`).join()}
              goalTitle={goal.title} initial={goal.milestones} barColor={statusBarColor[status]} />
          </section>

          <section aria-labelledby="history">
            <SectionTitle id="history">Reminders sent</SectionTitle>
            {reminders.length === 0 ? (
              <EmptyState
                icon={<MailIcon />}
                title="No reminders yet"
                description="Your first reminder for this goal goes out on your next reminder day."
              />
            ) : (
              <ol className="space-y-3">
                {reminders.map((r) => (
                  <li key={r.id}>
                    <Card className="p-4">
                      <p className="text-sm text-ink-muted">{formatDate(r.sentOn, { weekday: "short" })}</p>
                      <p className="mt-0.5 font-medium">{r.subject}</p>
                      <p className="mt-1 text-sm text-ink-muted">{r.preview}</p>
                    </Card>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
