"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchStaffPermissionContext,
  fetchStaffRoles,
  hasRevenueAnalyticsPermission,
} from "@/lib/rbac";

/**
 * Staff: requires dashboard:view or payments:view.
 * Non-staff admins: unrestricted.
 */
export function useRevenueAnalyticsAccess() {
  const [authScope, setAuthScope] = useState<"unknown" | "staff" | "other">("unknown");
  const [permissions, setPermissions] = useState<Set<string> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rawUser = typeof window !== "undefined" ? localStorage.getItem("user") : null;
        const parsedUser = rawUser ? (JSON.parse(rawUser) as Record<string, unknown>) : null;
        const userType = String(parsedUser?.type ?? parsedUser?.role ?? "").toLowerCase().trim();
        const staffLike = userType.includes("staff");
        if (!staffLike) {
          if (!cancelled) {
            setAuthScope("other");
            setPermissions(null);
          }
          return;
        }

        const vendorUserId = String(
          parsedUser?.vendorUserId ??
            parsedUser?.userId ??
            parsedUser?._id ??
            parsedUser?.id ??
            parsedUser?.staffId ??
            ""
        ).trim();

        const perms = new Set<string>();
        try {
          const ctx = await fetchStaffPermissionContext(vendorUserId || undefined);
          ctx.effectivePermissions.forEach((p) => {
            const key = String(p).trim();
            if (key) perms.add(key);
          });
        } catch {
          const mappings = await fetchStaffRoles(vendorUserId || undefined);
          mappings
            .filter((m) => !vendorUserId || m.vendorUserId === vendorUserId)
            .forEach((m) => {
              (m.permissions ?? []).forEach((p) => {
                const key = String(p).trim();
                if (key) perms.add(key);
              });
            });
        }

        if (!cancelled) {
          setAuthScope("staff");
          setPermissions(perms);
        }
      } catch {
        if (!cancelled) {
          setAuthScope("other");
          setPermissions(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const canView = useMemo(() => {
    if (authScope === "unknown") return false;
    if (authScope !== "staff") return true;
    return hasRevenueAnalyticsPermission(permissions);
  }, [authScope, permissions]);

  const resolving = authScope === "unknown";

  return { canView, resolving };
}
