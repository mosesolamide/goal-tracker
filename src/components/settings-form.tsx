"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertIcon, TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Hint, Input, Label, Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { deleteAccount, logOut, updateProfile } from "@/lib/actions";
import type { User } from "@/lib/types";

const TIME_ZONES = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
];

export function SettingsForm({ user }: { user: User }) {
  const router = useRouter();
  const toast = useToast();
  // The list is short, so make sure the user's own zone is always on it.
  const zones = TIME_ZONES.includes(user.timeZone) ? TIME_ZONES : [user.timeZone, ...TIME_ZONES];
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSaving(true);
    const result = await updateProfile({
      firstName: String(data.get("firstName") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      timeZone: String(data.get("timeZone") ?? user.timeZone),
    });
    setSaving(false);
    toast(result.ok ? "Settings saved." : result.error, result.ok ? "success" : "error");
  }

  async function onDelete() {
    setDeleting(true);
    const result = await deleteAccount();
    setDeleting(false);
    if (!result.ok) {
      toast(result.error, "error");
      return;
    }
    router.push("/");
  }

  return (
    <div className="space-y-6">
      <form method="post" onSubmit={onSave}>
        <Card className="p-5 sm:p-6">
          <SectionTitle>Profile</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" name="firstName" defaultValue={user.firstName} autoComplete="given-name" required />
              <Hint>Used to greet you in reminders.</Hint>
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={user.email} autoComplete="email" required />
              <Hint>Where your reminders go.</Hint>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="timeZone">Time zone</Label>
              <Select id="timeZone" name="timeZone" defaultValue={user.timeZone}>
                {zones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replaceAll("_", " ").replace("/", " / ")}
                  </option>
                ))}
              </Select>
              <Hint>Reminders arrive at the time you choose, in this time zone.</Hint>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              Save changes
            </Button>
          </div>
        </Card>
      </form>

      <Card className="flex items-center justify-between gap-4 p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Log out of this device</h2>
        <form action={logOut}>
          <Button type="submit" variant="secondary">
            Log out
          </Button>
        </form>
      </Card>

      <Card className="border-danger/40 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-danger">Delete account</h2>
        <p className="mt-1 text-ink-muted">
          Permanently deletes your account, your goals and your reminder history.
          This can&apos;t be undone.
        </p>

        {/* Two steps: never delete on the first click */}
        {!confirming ? (
          <Button variant="danger" className="mt-4" icon={<TrashIcon size={18} />} onClick={() => setConfirming(true)}>
            Delete my account
          </Button>
        ) : (
          <div role="alert" className="mt-4 rounded-lg bg-danger-soft p-4">
            <p className="flex items-start gap-2 font-medium text-danger">
              <AlertIcon className="mt-0.5 shrink-0" />
              Are you sure? Everything will be deleted for good.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button className="bg-danger text-white hover:bg-danger hover:brightness-110" loading={deleting} onClick={onDelete}>
                Yes, delete everything
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)} disabled={deleting}>
                Keep my account
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
