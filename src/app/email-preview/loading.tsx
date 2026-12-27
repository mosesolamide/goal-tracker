import { Skeleton } from "@/components/ui/card";

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8 sm:px-6">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-5 w-80" />
      <Skeleton className="mt-6 h-96 w-full rounded-card" />
    </div>
  );
}
