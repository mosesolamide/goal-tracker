import { Suspense, type ReactNode } from "react";
import { getCurrentUser } from "@/lib/data";
import { AppShell } from "@/components/app-shell";
import { ConfirmEmailBanner } from "@/components/confirm-email-banner";
import { SidebarUser, SidebarUserSkeleton } from "@/components/sidebar-user";
import { emailConfigured } from "@/lib/mailer";

// Only for logged-in users: src/proxy.ts redirects early, and src/lib/data.ts checks the session.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      user={
        <Suspense fallback={<SidebarUserSkeleton />}>
          <SidebarUser />
        </Suspense>
      }
    >
      <Suspense fallback={null}>
        <UnconfirmedEmail />
      </Suspense>
      {children}
    </AppShell>
  );
}

async function UnconfirmedEmail() {
  const user = await getCurrentUser();
  // Without email set up, there's no link to open.
  return user.emailVerified || !emailConfigured() ? null : <ConfirmEmailBanner email={user.email} />;
}
