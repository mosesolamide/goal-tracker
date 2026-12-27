import Link from "next/link";
import { LogoMark } from "@/components/icons";
import { APP_NAME } from "@/lib/config";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <LogoMark />
      <span>{APP_NAME}</span>
    </Link>
  );
}
