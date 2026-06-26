import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Auth for dashboard routes must run here — not in `dashboard/layout.tsx` with `cookies()`.
 * A layout that `await cookies()` is dynamic and slows every client-side page transition.
 */
export function middleware(request: NextRequest) {
  const p = request.nextUrl.pathname;

  if (!p.startsWith("/admin")) {
    return NextResponse.next();
  }

  if (p.startsWith("/admin/_next")) {
    return NextResponse.next();
  }

  if (p === "/admin" || p === "/admin/") {
    return NextResponse.next();
  }

  if (p.startsWith("/admin/login") || p.startsWith("/admin/forgot-password")) {
    // If already authenticated, do not allow staying on login page.
    if (p.startsWith("/admin/login") && request.cookies.get("gp_admin")?.value === "1") {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (request.cookies.get("gp_admin")?.value !== "1") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
