"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, Hint, Input, Label } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { requestPasswordReset, resetPassword } from "@/lib/actions";

export function ForgotPasswordForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setLoading(true);
    const result = await requestPasswordReset(email);
    setLoading(false);
    setError(result.ok ? "" : result.error);
    if (result.ok) setSentTo(email);
  }

  return (
    <Card className="w-full max-w-sm p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">{sentTo ? "Check your email" : "Reset your password"}</h1>
      <p className="mt-1 text-ink-muted" aria-live="polite">
        {sentTo
          ? `If there's an account for ${sentTo}, a link is on its way. It works for 1 hour.`
          : "We'll email you a link to choose a new one."}
      </p>
      {!sentTo && (
        <form method="post" onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" aria-invalid={!!error} />
            <FieldError>{error}</FieldError>
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Send me a link
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-medium text-brand-ink hover:underline">
          Back to log in
        </Link>
      </p>
    </Card>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    setLoading(true);
    const result = await resetPassword(token, password);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    toast("Password changed. You're logged in.");
    router.push("/dashboard");
  }

  return (
    <Card className="w-full max-w-sm p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Choose a new password</h1>
      <p className="mt-1 text-ink-muted">You&apos;ll be logged out everywhere else.</p>
      <form method="post" onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" aria-invalid={!!error} />
          {error ? <FieldError>{error}</FieldError> : <Hint>At least 8 characters.</Hint>}
        </div>
        <Button type="submit" className="w-full" loading={loading}>
          Save password
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/forgot-password" className="font-medium text-brand-ink hover:underline">
          Ask for a new link
        </Link>
      </p>
    </Card>
  );
}
