"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, Hint, Input, Label } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { logIn, signUp } from "@/lib/actions";

type Mode = "signup" | "login";
type Errors = { firstName?: string; email?: string; password?: string };

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const isSignup = mode === "signup";
  // New users go straight to upload; returning users go to their dashboard.
  const next = isSignup ? "/upload" : "/dashboard";

  // method="post" on the form: if it's submitted before the JavaScript loads,
  // the browser won't put the password in the URL.
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const firstName = String(data.get("firstName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");

    const found: Errors = {};
    if (isSignup && !firstName) found.firstName = "Enter your first name.";
    if (!/^\S+@\S+\.\S+$/.test(email)) found.email = "Enter a valid email, like you@example.com.";
    if (password.length < 8) found.password = "Use at least 8 characters.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    const result = await (isSignup
      ? signUp({ firstName, email, password, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })
      : logIn({ email, password }));
    setLoading(false);
    if (!result.ok) {
      toast(result.error, "error");
      return;
    }
    router.push(next);
  }

  return (
    <Card className="w-full max-w-sm p-6 sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">
        {isSignup ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-1 text-ink-muted">
        {isSignup ? "Then upload your goals. It takes 2 minutes." : "Log in to see your goals."}
      </p>

      <form method="post" onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        {isSignup && (
          <div>
            <Label htmlFor="firstName">First name</Label>
            <Input
              id="firstName"
              name="firstName"
              autoComplete="given-name"
              maxLength={60}
              aria-invalid={!!errors.firstName}
              aria-describedby={errors.firstName ? "firstName-error" : undefined}
            />
            <FieldError id="firstName-error">{errors.firstName}</FieldError>
          </div>
        )}
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          <FieldError id="email-error">{errors.email}</FieldError>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <Label htmlFor="password">Password</Label>
            {!isSignup && (
              <Link href="/forgot-password" className="text-sm font-medium text-brand-ink hover:underline">
                Forgot password?
              </Link>
            )}
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : isSignup ? "password-hint" : undefined}
          />
          {errors.password ? (
            <FieldError id="password-error">{errors.password}</FieldError>
          ) : (
            isSignup && <Hint id="password-hint">At least 8 characters.</Hint>
          )}
        </div>
        <Button type="submit" className="w-full" loading={loading}>
          {isSignup ? "Create account" : "Log in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        {isSignup ? "Already have an account? " : "New here? "}
        <Link href={isSignup ? "/login" : "/signup"} className="font-medium text-brand-ink hover:underline">
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </Card>
  );
}
