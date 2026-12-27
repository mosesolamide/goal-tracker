import type { GoalStatus } from "@/lib/goals";
import { AlertIcon, CheckCircleIcon, ClockIcon, TargetIcon } from "@/components/icons";

// Colour is always paired with an icon and a word, never colour alone.
const styles: Record<GoalStatus, { label: string; className: string; Icon: typeof ClockIcon }> = {
  "on-track": { label: "On track", className: "bg-success-soft text-success", Icon: TargetIcon },
  "due-soon": { label: "Due soon", className: "bg-warning-soft text-warning", Icon: ClockIcon },
  overdue: { label: "Overdue", className: "bg-danger-soft text-danger", Icon: AlertIcon },
  done: { label: "Done", className: "bg-brand-soft text-brand-ink", Icon: CheckCircleIcon },
};

export function StatusBadge({ status }: { status: GoalStatus }) {
  const { label, className, Icon } = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${className}`}
    >
      <Icon size={14} />
      {label}
    </span>
  );
}

export const statusBarColor: Record<GoalStatus, string> = {
  "on-track": "bg-success",
  "due-soon": "bg-warning",
  overdue: "bg-danger",
  done: "bg-brand",
};
