// Sends people without a session cookie to the login page.
// This is only a shortcut: src/lib/data.ts and src/lib/actions.ts check the session itself.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/config";

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/dashboard/:path*", "/goals/:path*", "/reminders/:path*", "/settings/:path*", "/upload/:path*", "/review/:path*"],
};
