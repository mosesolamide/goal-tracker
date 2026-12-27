"use client";

import { useState } from "react";
import { CheckCircleIcon } from "@/components/icons";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field";
import { confirmEmail, unsubscribe } from "@/lib/actions";

const COPY = {
  verify: {
    action: confirmEmail,
    title: "Confirm your email",
    text: "Then your reminders can reach you.",
    button: "Confirm my email",
    done: "Email confirmed",
    doneText: "Your reminders are ready to go.",
    link: { href: "/dashboard", label: "Go to my goals" },
  },
  unsubscribe: {
    action: unsubscribe,
    title: "Stop your reminders?",
    text: "Your goals stay saved. You can turn reminders back on any time.",
    button: "Stop my reminders",
    done: "Reminders stopped",
    doneText: "You won't get any more. Changed your mind? Turn them back on in Reminders.",
    link: { href: "/reminders", label: "Open Reminders" },
  },
};

/** Asks for a click first, because email apps open links by themselves to scan them. */
export function TokenAction({ kind, token }: { kind: keyof typeof COPY; token: string }) {
  const copy = COPY[kind];
  const [state, setState] = useState<"idle" | "working" | "done">("idle");
  const [error, setError] = useState("");

  async function run() {
    setState("working");
    const result = await copy.action(token);
    setError(result.ok ? "" : result.error);
    setState(result.ok ? "done" : "idle");
  }

  const done = state === "done";
  return (
    <Card className="w-full max-w-sm p-6 sm:p-8">
      <div aria-live="polite">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          {done && <CheckCircleIcon className="text-success" />}
          {done ? copy.done : copy.title}
        </h1>
        <p className="mt-1 text-ink-muted">{done ? copy.doneText : copy.text}</p>
      </div>
      {done ? (
        <ButtonLink href={copy.link.href} className="mt-6 w-full">
          {copy.link.label}
        </ButtonLink>
      ) : (
        <Button className="mt-6 w-full" loading={state === "working"} onClick={run}>
          {copy.button}
        </Button>
      )}
      <FieldError>{error}</FieldError>
    </Card>
  );
}
