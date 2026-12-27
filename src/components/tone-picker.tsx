"use client";

import { CheckCircleIcon } from "@/components/icons";
import type { Tone } from "@/lib/types";

export const TONES: { value: Tone; label: string; sample: string }[] = [
  {
    value: "gentle",
    label: "Gentle",
    sample: "Small steps count. Could you find 30 minutes this week for the portfolio build?",
  },
  {
    value: "coach",
    label: "Coach",
    sample: "12 days left. Design's done — block two evenings and get the homepage live.",
  },
  {
    value: "tough",
    label: "Tough love",
    sample: "You said December. It's the 16th. No more planning — ship the homepage this week.",
  },
];

export function TonePicker({ value, onChange }: { value: Tone; onChange: (t: Tone) => void }) {
  return (
    <div role="radiogroup" aria-label="Reminder tone" className="grid gap-3 md:grid-cols-3">
      {TONES.map((t) => {
        const selected = value === t.value;
        return (
          <label
            key={t.value}
            className={`flex cursor-pointer flex-col rounded-card border-2 p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
              selected ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/40"
            }`}
          >
            <input
              type="radio"
              name="tone"
              value={t.value}
              checked={selected}
              onChange={() => onChange(t.value)}
              className="sr-only"
            />
            <span className="flex items-center justify-between font-semibold">
              {t.label}
              {selected && <CheckCircleIcon className="text-brand-ink" />}
            </span>
            <span className="mt-2 text-sm text-ink-muted">&ldquo;{t.sample}&rdquo;</span>
          </label>
        );
      })}
    </div>
  );
}
