// Goal queries shared by the pages, the actions and the reminder scheduler.
import type { PoolClient } from "pg";
import { z } from "zod";
import { query } from "./db";
import type { Goal } from "./types";

const isRealDate = (s: string) => {
  const t = Date.parse(`${s}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(s);
};

/** Checks goals sent by the browser. */
export const GoalInput = z.object({
  id: z.string().max(100),
  title: z.string().trim().min(1, "Every goal needs a title.").max(200, "Keep goal titles under 200 characters."),
  deadline: z.string().refine(isRealDate, "Every goal needs a deadline."),
  why: z.string().trim().max(2000, "Keep the reason under 2,000 characters."),
  milestones: z
    .array(
      z.object({
        id: z.string().max(100),
        title: z.string().trim().min(1).max(200, "Keep milestones under 200 characters."),
        done: z.boolean(),
      }),
    )
    .max(50, "Use 50 milestones or fewer per goal."),
});

export const isUuid = (s: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);

export function findGoals(userId: string, goalId?: string): Promise<Goal[]> {
  return query<Goal>(
    `SELECT g.id, g.title, g.deadline::text AS deadline, g.why,
       COALESCE((SELECT json_agg(json_build_object('id', m.id, 'title', m.title, 'done', m.done) ORDER BY m.position)
                 FROM milestones m WHERE m.goal_id = g.id), '[]'::json) AS milestones
     FROM goals g WHERE g.user_id = $1 AND ($2::uuid IS NULL OR g.id = $2::uuid)
     ORDER BY g.deadline, g.created_at`,
    [userId, goalId ?? null],
  );
}

/** Saves the milestone list of one goal: updates the ones it has, adds new ones, removes the rest. */
export async function writeMilestones(client: PoolClient, goalId: string, goal: z.infer<typeof GoalInput>) {
  // A goal with no steps could never be marked as done, so the goal itself becomes the step.
  const list = goal.milestones.length ? goal.milestones : [{ id: "", title: goal.title, done: false }];
  const keep = list.map((m) => m.id).filter(isUuid);
  await client.query("DELETE FROM milestones WHERE goal_id = $1 AND NOT (id = ANY($2::uuid[]))", [goalId, keep]);
  for (const [position, m] of list.entries()) {
    const updated = isUuid(m.id)
      ? await client.query("UPDATE milestones SET title = $3, position = $4 WHERE id = $2 AND goal_id = $1", [goalId, m.id, m.title, position])
      : null;
    if (!updated?.rowCount) {
      await client.query("INSERT INTO milestones (goal_id, title, done, position) VALUES ($1, $2, $3, $4)", [goalId, m.title, m.done, position]);
    }
  }
}
