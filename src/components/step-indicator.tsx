import { CheckIcon } from "@/components/icons";

const STEPS = ["Create account", "Upload PDF", "Confirm goals"];

/** Shows new users exactly where they are in the 3-step setup. */
export function StepIndicator({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Setup progress" className="flex items-center gap-2 text-sm">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                done
                  ? "bg-brand text-white"
                  : active
                    ? "border-2 border-brand text-brand-ink"
                    : "border border-line text-ink-muted"
              }`}
            >
              {done ? <CheckIcon size={14} /> : n}
            </span>
            <span className={`hidden sm:inline ${active ? "font-semibold" : "text-ink-muted"}`}>
              {label}
              {done && <span className="sr-only"> (done)</span>}
            </span>
            {n < STEPS.length && <span className="h-px w-6 bg-line sm:w-10" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
