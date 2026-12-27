"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { ProgressBar } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import { setMilestoneDone } from "@/lib/actions";
import type { Milestone } from "@/lib/types";

export function MilestoneChecklist({
  goalTitle,
  initial,
  barColor = "bg-brand",
}: {
  goalTitle: string;
  initial: Milestone[];
  barColor?: string;
}) {
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const done = items.filter((m) => m.done).length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  async function toggle(id: string) {
    const before = items;
    const next = items.map((m) => (m.id === id ? { ...m, done: !m.done } : m));
    const item = next.find((m) => m.id === id)!;
    setItems(next); // update the screen straight away

    const result = await setMilestoneDone(id, item.done);
    if (!result.ok) {
      setItems(before); // put it back if saving failed
      toast(result.error, "error");
      return;
    }
    if (item.done) {
      toast(next.every((m) => m.done) ? `You finished "${goalTitle}". Huge.` : `Nice — "${item.title}" done.`);
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <ProgressBar value={pct} label={`${goalTitle} progress`} colorClass={barColor} />
        <span className="shrink-0 text-sm font-medium">
          {done} of {items.length} done
        </span>
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {items.map((m) => (
          <li key={m.id}>
            {/* The whole row is the tap target */}
            <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 hover:bg-subtle">
              <input type="checkbox" checked={m.done} onChange={() => toggle(m.id)} className="peer sr-only" />
              <span
                aria-hidden="true"
                className={`flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ${
                  m.done ? "border-brand bg-brand text-white" : "border-line"
                }`}
              >
                {m.done && <CheckIcon size={14} strokeWidth={3} />}
              </span>
              <span className={m.done ? "text-ink-muted line-through" : ""}>{m.title}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
