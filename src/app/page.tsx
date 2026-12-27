import Link from "next/link";
import { ArrowRightIcon, CheckIcon, FileIcon, MailIcon, SparklesIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { APP_NAME } from "@/lib/config";

const STEPS = [
  { Icon: FileIcon, title: "Upload your goals", text: "Drop in the PDF where you wrote down what you want to achieve." },
  { Icon: SparklesIcon, title: "Check what we found", text: "We turn it into clear goals, deadlines and milestones. Edit anything." },
  { Icon: MailIcon, title: "Get reminders that push you", text: "Short, honest emails and phone notifications that tell you exactly what to nail this week." },
];

const PERKS = [
  "Pick your tone: gentle, coach or tough love",
  "More reminders as deadlines get close",
  "Pause or unsubscribe any time",
];

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-lg px-3 font-medium text-ink-muted hover:text-ink"
          >
            Log in
          </Link>
          <ButtonLink href="/signup" variant="secondary" className="hidden sm:inline-flex">
            Sign up
          </ButtonLink>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-18">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand-ink">
              <SparklesIcon size={16} />
              Built for people in tech
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
              You wrote your goals down. Now actually hit them.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink-muted">
              Upload your goals as a PDF. {APP_NAME} turns them into a plan and emails you
              reminders that tell you what to focus on, right when it matters.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <ButtonLink href="/signup" size="lg">
                Upload your goals — it&apos;s free
                <ArrowRightIcon size={18} />
              </ButtonLink>
              <p className="text-sm text-ink-muted">No card needed. Takes 2 minutes.</p>
            </div>
          </div>

          {/* Example reminder email */}
          <Card className="mx-auto w-full max-w-md overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line px-5 py-3 text-sm">
              <MailIcon size={18} className="shrink-0 text-ink-muted" />
              <div className="min-w-0">
                <p className="font-medium">12 days left on your portfolio</p>
                <p className="text-ink-muted">From {APP_NAME} · Monday, 8:00</p>
              </div>
            </div>
            <div className="space-y-4 p-5">
              <p>Hey Tobi,</p>
              <p>
                You said December is when the portfolio ships. The design is done, so this
                week is all about the build. Block two evenings and get the homepage live.
              </p>
              <div>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium">Ship my portfolio site</span>
                  <span className="text-ink-muted">2 of 4</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-subtle">
                  <div className="h-full w-1/2 rounded-full bg-brand" />
                </div>
              </div>
              <span className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-[15px] font-medium text-white">
                Update my progress
              </span>
            </div>
          </Card>
        </section>

        {/* How it works */}
        <section aria-labelledby="how" className="border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="how" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
              How it works
            </h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map(({ Icon, title, text }, i) => (
                <li key={title} className="rounded-card border border-line bg-page p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
                      <Icon />
                    </span>
                    <span className="text-sm font-semibold text-ink-muted">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-ink-muted">{text}</p>
                </li>
              ))}
            </ol>

            <ul className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-3 text-ink-muted">
              {PERKS.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckIcon size={18} className="text-success" />
                  {t}
                </li>
              ))}
            </ul>

            <div className="mt-10 flex justify-center">
              <ButtonLink href="/signup" size="lg">
                Get started
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-ink-muted sm:flex-row sm:justify-between sm:px-6">
        <p>© {APP_NAME}</p>
        <Link href="/email-preview" className="hover:text-ink">
          See a sample reminder email
        </Link>
      </footer>
    </div>
  );
}
