import { Skeleton } from "@/components/ui/card";

// Shown instantly while a page's data loads.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-5 w-72" />
      <Skeleton className="mt-6 h-48 w-full rounded-card" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-20 rounded-card" />
      </div>
    </div>
  );
}
