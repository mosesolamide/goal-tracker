"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlusIcon, SparklesIcon, TargetIcon, TrashIcon, XIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Label, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { deleteGoal, saveGoals, updateGoal } from "@/lib/actions";
import type { Goal } from "@/lib/types";

// Temporary ids for goals/milestones added on this screen.
// The database assigns real ids when saving.
const newId = (prefix: string) => `${prefix}-new-${crypto.randomUUID()}`;

const blankGoal = (): Goal => ({
  id: newId("goal"),
  title: "",
  deadline: "",
  why: "",
  milestones: [{ id: newId("m"), title: "", done: false }],
});

/** Confirms new goals, or edits one saved goal when `editing` is set. */
export function GoalReviewEditor({ initialGoals, editing = false }: { initialGoals: Goal[]; editing?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [goals, setGoals] = useState(initialGoals);
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function update(id: string, patch: Partial<Goal>) {
    setGoals((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  }

  function remove(id: string) {
    const goal = goals.find((g) => g.id === id);
    setGoals((gs) => gs.filter((g) => g.id !== id));
    if (goal) toast(`Removed "${goal.title || "Untitled goal"}"`);
  }

  function addGoal() {
    setGoals((gs) => [...gs, blankGoal()]);
  }

  async function save() {
    const missing = goals.find((g) => !g.title.trim());
    if (missing) {
      toast("Every goal needs a title. Fill it in or remove the goal.", "error");
      document.getElementById(`title-${missing.id}`)?.focus();
      return;
    }
    const undated = goals.find((g) => !g.deadline);
    if (undated) {
      toast(`Pick a deadline for "${undated.title}".`, "error");
      document.getElementById(`deadline-${undated.id}`)?.focus();
      return;
    }
    setSaving(true);
    // Drop empty milestone rows before saving.
    const cleaned = goals.map((g) => ({ ...g, milestones: g.milestones.filter((m) => m.title.trim()) }));
    const result = await (editing ? updateGoal(cleaned[0]) : saveGoals(cleaned));
    setSaving(false);
    if (!result.ok) {
      toast(result.error, "error");
      return;
    }
    toast(editing ? "Goal updated." : "Goals saved. Your reminders are set.");
    router.push(editing ? `/goals/${goals[0].id}` : "/dashboard");
  }

  async function deleteSaved() {
    setDeleting(true);
    const result = await deleteGoal(goals[0].id);
    setDeleting(false);
    if (!result.ok) {
      toast(result.error, "error");
      return;
    }
    toast("Goal deleted.");
    router.push("/goals");
  }

  return (
    <div>
      {!editing && initialGoals.length > 0 && (
      <div className="mb-6 flex items-start gap-3 rounded-card bg-brand-soft p-4 text-brand-ink">
        <SparklesIcon className="mt-0.5 shrink-0" />
        <p className="text-sm font-medium">
          We found {initialGoals.length} goal{initialGoals.length === 1 ? "" : "s"} in your PDF. Check the
          details, fix anything we got wrong, then start your reminders.
        </p>
      </div>
      )}

      {goals.length === 0 ? (
        <EmptyState
          icon={<TargetIcon />}
          title="No goals yet"
          description="Add at least one goal so we know what to remind you about."
          action={
            <Button icon={<PlusIcon size={18} />} onClick={addGoal}>
              Add a goal
            </Button>
          }
        />
      ) : (
        <ol className="space-y-4">
          {goals.map((goal, i) => (
            <li key={goal.id}>
              <Card className="p-5 sm:p-6">
                {!editing && (
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-ink-muted">Goal {i + 1}</span>
                  <Button
                    variant="ghost"
                    className="-mr-2 text-danger hover:text-danger"
                    icon={<TrashIcon size={18} />}
                    onClick={() => remove(goal.id)}
                    aria-label={`Remove goal ${i + 1}`}
                  >
                    Remove
                  </Button>
                </div>
                )}

                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_190px]">
                  <div>
                    <Label htmlFor={`title-${goal.id}`}>Goal</Label>
                    <Input
                      id={`title-${goal.id}`}
                      value={goal.title}
                      placeholder="e.g. Ship my portfolio site"
                      onChange={(e) => update(goal.id, { title: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`deadline-${goal.id}`}>Deadline</Label>
                    <Input
                      id={`deadline-${goal.id}`}
                      type="date"
                      value={goal.deadline}
                      onChange={(e) => update(goal.id, { deadline: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <Label htmlFor={`why-${goal.id}`}>Why it matters</Label>
                  <Textarea
                    id={`why-${goal.id}`}
                    rows={2}
                    value={goal.why}
                    placeholder="Your reminders use this to keep you motivated."
                    onChange={(e) => update(goal.id, { why: e.target.value })}
                  />
                </div>

                <fieldset className="mt-4">
                  <legend className="mb-1.5 text-sm font-medium">Milestones</legend>
                  <ul className="space-y-2">
                    {goal.milestones.map((m, mi) => (
                      <li key={m.id} className="flex items-center gap-2">
                        <span className="w-5 shrink-0 text-right text-sm text-ink-muted">{mi + 1}.</span>
                        <Input
                          aria-label={`Milestone ${mi + 1}`}
                          value={m.title}
                          placeholder="A step towards this goal"
                          onChange={(e) =>
                            update(goal.id, {
                              milestones: goal.milestones.map((x) =>
                                x.id === m.id ? { ...x, title: e.target.value } : x,
                              ),
                            })
                          }
                        />
                        <button
                          type="button"
                          aria-label={`Remove milestone ${mi + 1}`}
                          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-danger"
                          onClick={() =>
                            update(goal.id, { milestones: goal.milestones.filter((x) => x.id !== m.id) })
                          }
                        >
                          <XIcon size={18} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant="ghost"
                    className="mt-2 text-brand-ink hover:text-brand-ink"
                    icon={<PlusIcon size={18} />}
                    onClick={() =>
                      update(goal.id, {
                        milestones: [...goal.milestones, { id: newId("m"), title: "", done: false }],
                      })
                    }
                  >
                    Add milestone
                  </Button>
                </fieldset>
              </Card>
            </li>
          ))}
        </ol>
      )}

      {!editing && goals.length > 0 && (
        <Button variant="secondary" className="mt-4 w-full" icon={<PlusIcon size={18} />} onClick={addGoal}>
          Add another goal
        </Button>
      )}

      {/* Main action stays stuck to the bottom so it's always one tap away */}
      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-line bg-page/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <Button size="lg" className="w-full" loading={saving} disabled={goals.length === 0} onClick={save}>
          {editing ? "Save changes" : "Looks good, start my reminders"}
        </Button>
      </div>

      {editing && (
        <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          {confirmingDelete ? (
            <>
              <p className="font-medium text-danger">Delete this goal and its reminder history?</p>
              <Button variant="danger" loading={deleting} onClick={deleteSaved}>
                Yes, delete it
              </Button>
              <Button variant="ghost" disabled={deleting} onClick={() => setConfirmingDelete(false)}>
                Keep it
              </Button>
            </>
          ) : (
            <Button variant="danger" icon={<TrashIcon size={18} />} onClick={() => setConfirmingDelete(true)}>
              Delete goal
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
