import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/password-forms";
import { Skeleton } from "@/components/ui/card";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

type Props = PageProps<"/reset-password">;

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-56 w-full max-w-sm rounded-card" />}>
      <WithToken searchParams={searchParams} />
    </Suspense>
  );
}

async function WithToken({ searchParams }: Pick<Props, "searchParams">) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : ""} />;
}
