import type { Metadata } from "next";
import { Suspense } from "react";
import { TokenAction } from "@/components/token-action";
import { Skeleton } from "@/components/ui/card";

export const metadata: Metadata = { title: "Confirm your email", referrer: "no-referrer" };

type Props = PageProps<"/verify">;

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-56 w-full max-w-sm rounded-card" />}>
      <WithToken searchParams={searchParams} />
    </Suspense>
  );
}

async function WithToken({ searchParams }: Pick<Props, "searchParams">) {
  const { token } = await searchParams;
  return <TokenAction kind="verify" token={typeof token === "string" ? token : ""} />;
}
