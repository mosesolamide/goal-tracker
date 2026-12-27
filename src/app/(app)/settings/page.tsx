import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";
import { PageHeader } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" description="Your profile and account." />
      <SettingsForm user={user} />
    </div>
  );
}
