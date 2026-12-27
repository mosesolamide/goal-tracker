import { getCurrentUser } from "@/lib/data";

/** Account box at the bottom of the desktop sidebar. */
export async function SidebarUser() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-3 rounded-lg px-2 py-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-ink">
        {user.firstName[0]}
      </span>
      <div className="min-w-0 text-sm">
        <p className="truncate font-medium">{user.firstName}</p>
        <p className="truncate text-ink-muted">{user.email}</p>
      </div>
    </div>
  );
}

export function SidebarUserSkeleton() {
  return (
    <div className="flex items-center gap-3 px-2 py-2" aria-hidden="true">
      <span className="size-9 animate-pulse rounded-full bg-subtle" />
      <div className="flex-1 space-y-1.5">
        <div className="h-3 w-16 animate-pulse rounded bg-subtle" />
        <div className="h-3 w-28 animate-pulse rounded bg-subtle" />
      </div>
    </div>
  );
}
