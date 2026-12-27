import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GoalReviewEditor } from "@/components/goal-review-editor";
import { ArrowLeftIcon } from "@/components/icons";
import { PageHeader, Skeleton } from "@/components/ui/card";
import { getGoal } from "@/lib/data";

export const metadata: Metadata = { title: "Edit goal" };

export default function EditGoalPage({ params }: PageProps<"/goals/[id]/edit">) {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-card" />}>
        <EditGoal params={params} />
      </Suspense>
    </div>
  );
}

async function EditGoal({ params }: { params: Promise<{ id: string }> }) {
  const goal = await getGoal((await params).id);
  if (!goal) notFound();
  return (
    <>
      <Link
        href={`/goals/${goal.id}`}
        className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeftIcon size={18} />
        Back to goal
      </Link>
      <PageHeader title="Edit goal" description="Change the goal, its deadline or its milestones." />
      <GoalReviewEditor key={JSON.stringify(goal)} initialGoals={[goal]} editing />
    </>
  );
}
