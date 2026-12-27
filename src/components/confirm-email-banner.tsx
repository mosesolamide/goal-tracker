"use client";

import { useState } from "react";
import { MailIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { resendVerification } from "@/lib/actions";

/** Reminders only go to confirmed addresses, so nobody can sign up someone else. */
export function ConfirmEmailBanner({ email }: { email: string }) {
  const toast = useToast();
  const [sending, setSending] = useState(false);

  async function resend() {
    setSending(true);
    const result = await resendVerification();
    setSending(false);
    toast(result.ok ? `Link sent to ${email}.` : result.error, result.ok ? "success" : "error");
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-card bg-warning-soft p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-3 text-sm font-medium text-warning">
        <MailIcon size={18} className="mt-0.5 shrink-0" />
        Confirm your email to start getting reminders. Open the link we sent to {email}.
      </p>
      <Button variant="secondary" loading={sending} onClick={resend}>
        Send it again
      </Button>
    </div>
  );
}
