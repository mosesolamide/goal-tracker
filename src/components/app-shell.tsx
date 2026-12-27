import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { UploadIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { NavLinks, NavList } from "@/components/nav-links";

/** `user` is the account box at the bottom of the sidebar (loaded on the server). */
export function AppShell({ children, user }: { children: ReactNode; user: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo href="/dashboard" />
        </div>
        <nav aria-label="Main" className="mt-8 flex flex-col gap-1">
          <Suspense fallback={<NavList variant="sidebar" />}>
            <NavLinks variant="sidebar" />
          </Suspense>
        </nav>

        <Link
          href="/upload"
          className="mt-6 flex min-h-11 items-center gap-3 rounded-lg border border-dashed border-line px-3 text-sm font-medium text-ink-muted hover:border-brand hover:text-brand-ink"
        >
          <UploadIcon size={18} />
          Upload new goals
        </Link>

        <div className="mt-auto">{user}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
          <Logo href="/dashboard" />
          <Link
            href="/upload"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-brand-ink"
          >
            <UploadIcon size={18} />
            Upload
          </Link>
        </header>

        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
          {children}
        </main>

        {/* Mobile bottom tab bar */}
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <Suspense fallback={<NavList variant="tabbar" />}>
            <NavLinks variant="tabbar" />
          </Suspense>
        </nav>
      </div>
    </div>
  );
}
