"use client";

import { useLayoutEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthState } from "@/components/providers/ApiAuthProvider";
import { getStoredToken } from "@/lib/api";

function isPublicPath(pathname: string): boolean {
  const loginPath = "/login";
  const forgotPath = "/forgot-password";
  return pathname === loginPath || pathname.startsWith(forgotPath);
}

/**
 * Blocks rendering of protected children until auth state is resolved,
 * preventing protected UI flash during redirects.
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, authenticated } = useAuthState();

  useLayoutEffect(() => {
    if (!ready) return;
    if (isPublicPath(pathname)) return;
    if (!authenticated && !getStoredToken()) {
      router.replace("/login");
    }
  }, [authenticated, pathname, ready, router]);

  if (!ready) return null;
  if (!isPublicPath(pathname) && !authenticated && !getStoredToken()) return null;
  return <>{children}</>;
}

