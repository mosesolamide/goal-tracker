import type { Metadata } from "next";
import { GoalRow } from "@/components/goal-card";
import { TargetIcon, UploadIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getGoals, getToday } from "@/lib/data";
import { progress } from "@/lib/goals";

export const metadata: Metadata = { title: "Goals" };

export default async function GoalsPage() {
  const goals = await getGoals();
  const today = await getToday();
  const active = goals
    .filter((g) => progress(g) < 100)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  const completed = goals.filter((g) => progress(g) === 100);

  return (
    <div>
      <PageHeader
        title="Goals"
        description="Sorted by deadline, nearest first."
        action={
          <ButtonLink href="/upload" variant="secondary" icon={<UploadIcon size={18} />}>
            Upload new PDF
          </ButtonLink>
        }
      />

      {goals.length === 0 ? (
        <EmptyState
          icon={<TargetIcon />}
          title="You don't have any goals yet"
          description="Upload the PDF with your goals and we'll set everything up for you."
          action={<ButtonLink href="/upload">Upload your goals</ButtonLink>}
        />
      ) : (
        <>
          <section aria-labelledby="active">
            <SectionTitle id="active">In progress ({active.length})</SectionTitle>
            <ul className="space-y-3">
              {active.map((g) => (
                <li key={g.id}>
                  <GoalRow goal={g} today={today} />
                </li>
              ))}
            </ul>
          </section>

          {completed.length > 0 && (
            <section aria-labelledby="completed" className="mt-10">
              <SectionTitle id="completed">Completed ({completed.length})</SectionTitle>
              <ul className="space-y-3">
                {completed.map((g) => (
                  <li key={g.id}>
                    <GoalRow goal={g} today={today} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
