"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircleIcon, MailIcon, PauseIcon } from "@/components/icons";
import { TonePicker } from "@/components/tone-picker";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Hint, Input, Label, Select, Switch } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { saveReminderSettings, sendTestEmail } from "@/lib/actions";
import type { Frequency, ReminderSettings } from "@/lib/types";

const FREQUENCIES: { value: Frequency; label: string; text: string }[] = [
  { value: "smart", label: "Smart", text: "Weekly, then more often as a deadline gets close. Recommended." },
  { value: "weekly", label: "Weekly", text: "One reminder a week on the day you choose." },
  { value: "daily", label: "Daily", text: "A short nudge every day." },
];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function ReminderSettingsForm({ initial, email }: { initial: ReminderSettings; email: string }) {
  const toast = useToast();
  const [s, setS] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const set = (patch: Partial<ReminderSettings>) => setS((x) => ({ ...x, ...patch }));

  async function save() {
    setSaving(true);
    const result = await saveReminderSettings(s);
    setSaving(false);
    toast(result.ok ? "Reminder settings saved." : result.error, result.ok ? "success" : "error");
  }

  async function sendTest() {
    setSending(true);
    const result = await sendTestEmail();
    setSending(false);
    toast(result.ok ? `Test email sent to ${email}.` : result.error, result.ok ? "success" : "error");
  }

  // Pausing saves straight away, so people don't think they're paused when they aren't.
  async function setPaused(paused: boolean) {
    const next = { ...s, paused };
    setS(next);
    const result = await saveReminderSettings(next);
    if (!result.ok) {
      setS(s);
      toast(result.error, "error");
      return;
    }
    toast(paused ? "Reminders paused. Turn them back on any time." : "Reminders are back on.");
  }

  return (
    <div className="space-y-6">
      {/* On/off sits at the top so it's easy to find */}
      <Card className={`p-5 ${s.paused ? "border-warning/40 bg-warning-soft" : ""}`}>
        <Switch
          id="reminders-on"
          checked={!s.paused}
          onChange={(on) => setPaused(!on)}
          label={s.paused ? "Reminders are paused" : "Reminders are on"}
          description={
            s.paused ? "You won't get any until you turn this back on." : `We email you at ${email}, and notify any device you turn on below.`
          }
        />
        {s.paused && (
          <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-warning">
            <PauseIcon size={16} /> Paused
          </p>
        )}
      </Card>

      <fieldset disabled={s.paused} className="space-y-6 disabled:opacity-55">
        <Card className="p-5 sm:p-6">
          <SectionTitle>How often</SectionTitle>
          <div role="radiogroup" aria-label="How often" className="space-y-2">
            {FREQUENCIES.map((f) => {
              const selected = s.frequency === f.value;
              return (
                <label
                  key={f.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                    selected ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="frequency"
                    value={f.value}
                    checked={selected}
                    onChange={() => set({ frequency: f.value })}
                    className="mt-1 size-4 accent-brand"
                  />
                  <span>
                    <span className="block font-semibold">{f.label}</span>
                    <span className="block text-sm text-ink-muted">{f.text}</span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {s.frequency !== "daily" && (
              <div>
                <Label htmlFor="day">Day</Label>
                <Select id="day" value={s.day} onChange={(e) => set({ day: e.target.value })}>
                  {DAYS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </Select>
              </div>
            )}
            <div>
              <Label htmlFor="time">Time</Label>
              <Input id="time" type="time" value={s.time} onChange={(e) => set({ time: e.target.value })} />
              <Hint>
                In your time zone.{" "}
                <Link href="/settings" className="font-medium text-brand-ink hover:underline">
                  Change
                </Link>
              </Hint>
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle>Tone</SectionTitle>
          <p className="-mt-1 mb-4 text-ink-muted">How should your reminders sound?</p>
          <TonePicker value={s.tone} onChange={(tone) => set({ tone })} />
        </Card>

        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-semibold">See what you&apos;ll get</h2>
            <p className="text-sm text-ink-muted">
              Send a test email or{" "}
              <Link href="/email-preview" className="font-medium text-brand-ink hover:underline">
                preview it here
              </Link>
              .
            </p>
          </div>
          <Button variant="secondary" icon={<MailIcon size={18} />} loading={sending} onClick={sendTest}>
            Send me a test email
          </Button>
        </Card>
      </fieldset>

      <div className="flex justify-end">
        <Button
          size="lg"
          className="w-full sm:w-auto"
          loading={saving}
          disabled={s.paused}
          icon={<CheckCircleIcon size={18} />}
          onClick={save}
        >
          Save changes
        </Button>
      </div>
    </div>
  );
}
