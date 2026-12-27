import type { Metadata } from "next";
import { PhoneCard } from "@/components/phone";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import { PageHeader } from "@/components/ui/card";
import { getCurrentUser, getPushSetup, getReminderSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Reminders" };

export default async function RemindersPage() {
  const [settings, user, push] = await Promise.all([getReminderSettings(), getCurrentUser(), getPushSetup()]);
  return (
    <div className="max-w-3xl">
      <PageHeader title="Reminders" description="Choose when you hear from us and how it sounds." />
      <ReminderSettingsForm initial={settings} email={user.email} />
      <PhoneCard publicKey={push.publicKey} endpoints={push.endpoints} />
    </div>
  );
}
