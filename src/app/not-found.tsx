import { TargetIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Logo />
      <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
        <TargetIcon size={26} />
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">We couldn&apos;t find that page</h1>
        <p className="mt-1 text-ink-muted">It may have been moved or deleted.</p>
      </div>
      <ButtonLink href="/dashboard">Go to your dashboard</ButtonLink>
    </div>
  );
}
