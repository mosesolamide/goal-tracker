import type { Metadata } from "next";
import { GoalReviewEditor } from "@/components/goal-review-editor";
import { StepIndicator } from "@/components/step-indicator";
import { getExtractedGoals } from "@/lib/data";

export const metadata: Metadata = { title: "Check your goals" };

export default async function ReviewPage() {
  const goals = await getExtractedGoals();
  return (
    <div>
      <StepIndicator current={3} />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight sm:text-3xl">Check your goals</h1>
      <p className="mb-6 mt-2 text-ink-muted">Edit, remove or add anything before your reminders start.</p>
      <GoalReviewEditor key={goals.map((g) => g.id).join()} initialGoals={goals} />
    </div>
  );
}
