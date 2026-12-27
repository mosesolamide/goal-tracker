import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center px-4 py-8">
      <Logo />
      <div className="flex w-full flex-1 items-center justify-center py-10">{children}</div>
    </div>
  );
}
