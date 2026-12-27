"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellIcon, HomeIcon, SettingsIcon, TargetIcon } from "@/components/icons";

// Four items, no more. Same items on desktop (sidebar) and mobile (bottom bar).
const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: HomeIcon },
  { href: "/goals", label: "Goals", Icon: TargetIcon },
  { href: "/reminders", label: "Reminders", Icon: BellIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
] as const;

type Variant = "sidebar" | "tabbar";

function isActive(pathname: string | null, href: string) {
  return !!pathname && (pathname === href || pathname.startsWith(`${href}/`));
}

/** Menu links with no active item. Used while the current URL is loading. */
export function NavList({ variant, pathname = null }: { variant: Variant; pathname?: string | null }) {
  return NAV.map(({ href, label, Icon }) => {
    const active = isActive(pathname, href);
    const cls =
      variant === "sidebar"
        ? `flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium transition-colors ${
            active ? "bg-brand-soft text-brand-ink" : "text-ink-muted hover:bg-subtle hover:text-ink"
          }`
        : `flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
            active ? "text-brand-ink" : "text-ink-muted"
          }`;
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cls}>
        <Icon size={variant === "sidebar" ? 20 : 22} />
        {label}
      </Link>
    );
  });
}

/** Menu links that highlight the page you're on. */
export function NavLinks({ variant }: { variant: Variant }) {
  const pathname = usePathname();
  return <NavList variant={variant} pathname={pathname} />;
}
