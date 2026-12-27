import { Skeleton } from "@/components/ui/card";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="mt-8 h-9 w-2/3" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="mt-8 h-64 w-full rounded-card" />
    </div>
  );
}
